// RESPONSIBILITY: Service orchestrating fail-closed TOTP MFA status, setup, verify/enable, and disable flows (AD-U05-B01).
// FLOW: AdminSettingsSecurityMfaController -> AdminSettingsSecurityMfaService -> core helpers & MFA repository

import { randomUUID } from 'node:crypto';
import {
  BadRequestException, ConflictException, HttpStatus, Injectable, Optional,
  ServiceUnavailableException, UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  MfaCipherError, MfaEncryptionKeyError, decryptMfaSecret, encryptMfaSecret, parseMfaEncryptionKey,
} from '@/core/identity/helpers/core-mfa-cipher.helper.js';
import { buildTotpOtpAuthUri, generateTotpSecret, verifyTotpCode } from '@/core/identity/helpers/core-totp.helper.js';

import { ADMIN_SETTINGS_SECURITY_UUID_RE } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-constants/admin-settings-security.constants.js';
import { AdminSettingsSecurityMfaCodeDto } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-dto/admin-settings-security-mfa.dto.js';
import {
  AdminSettingsSecurityDatabaseUnavailableException, AdminSettingsSecurityNotFoundException,
  AdminSettingsSecurityUnauthorizedException, AdminSettingsSecurityValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-exceptions/admin-settings-security.exceptions.js';
import { AdminSettingsSecurityMfaRepository, type UserMfaStateRecord } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-mfa.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';

export interface AdminSettingsMfaStatusResult { readonly enabled: boolean; readonly enrolledAt: string | null; readonly keyConfigured: boolean; }
export interface AdminSettingsMfaSetupResult { readonly otpauthUri: string; readonly secretMasked: string; readonly manualEntryKey: string; }
export interface AdminSettingsMfaToggleResult { readonly enabled: boolean; readonly enrolledAt: string | null; }

const maskTotpSecret = (secret: string): string =>
  secret.length >= 10 ? `${secret.slice(0, 4)}****${secret.slice(-4)}` : '****';

@Injectable()
export class AdminSettingsSecurityMfaService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly mfaRepository: AdminSettingsSecurityMfaRepository,
  ) {}

  private assertDb(): DataSource {
    if (!this.dataSource?.isInitialized) throw new AdminSettingsSecurityDatabaseUnavailableException();
    return this.dataSource;
  }

  private assertActorId(actorId?: string): string {
    const trimmed = actorId?.trim();
    if (!trimmed || !ADMIN_SETTINGS_SECURITY_UUID_RE.test(trimmed)) throw new AdminSettingsSecurityUnauthorizedException();
    return trimmed.toLowerCase();
  }

  private normalizeLibraryId(libraryId?: string): string | null {
    const trimmed = libraryId?.trim();
    return trimmed && ADMIN_SETTINGS_SECURITY_UUID_RE.test(trimmed) ? trimmed.toLowerCase() : null;
  }

  private checkEncryptionKey(throwOnInvalid: boolean): boolean {
    let key: Buffer | undefined;
    try {
      key = parseMfaEncryptionKey();
      return true;
    } catch (err) {
      if (!(err instanceof MfaEncryptionKeyError)) throw err;
      if (!throwOnInvalid) return false;
      throw new ServiceUnavailableException({ error: 'SERVICE_UNAVAILABLE', errorCode: err.code, message: err.code });
    } finally {
      key?.fill(0);
    }
  }

  private validateCode(rawCode: unknown): string {
    const dto = plainToInstance(AdminSettingsSecurityMfaCodeDto, { code: rawCode });
    if (validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }).length > 0) {
      throw new AdminSettingsSecurityValidationException('TOTP code must be exactly 6 digits', { code: ['TOTP code must be exactly 6 digits'] });
    }
    return dto.code;
  }

  private verifyEncryptedSecret(state: UserMfaStateRecord, code: string): void {
    let secret: string;
    try {
      secret = decryptMfaSecret(state.mfaSecretEncrypted!);
    } catch (err) {
      if (err instanceof MfaEncryptionKeyError || err instanceof MfaCipherError) {
        throw new ServiceUnavailableException({ error: 'SERVICE_UNAVAILABLE', errorCode: err.code, message: err.code });
      }
      throw err;
    }
    if (!verifyTotpCode(secret, code)) {
      throw new UnauthorizedException({ error: 'UNAUTHORIZED', errorCode: 'MFA_CODE_INVALID', message: 'Invalid verification code' });
    }
  }

  private async runToggleTx(actorId: string | undefined, code: unknown, libraryId: string | undefined, actorRole: string, mode: 'enable' | 'disable'): Promise<ApiSuccess<AdminSettingsMfaToggleResult>> {
    const validActorId = this.assertActorId(actorId);
    this.checkEncryptionKey(true);
    const validCode = this.validateCode(code);
    const requestId = randomUUID();
    const apply = async (manager: EntityManager): Promise<ApiSuccess<AdminSettingsMfaToggleResult>> => {
      const state = await this.mfaRepository.getUserMfaState(manager, validActorId, true);
      if (!state) throw new AdminSettingsSecurityNotFoundException('User account not found');
      if (mode === 'enable') {
        if (state.mfaEnabled) throw new ConflictException({ error: 'CONFLICT', errorCode: 'MFA_ALREADY_ENABLED', message: 'MFA is already enabled for this account' });
        if (!state.mfaSecretEncrypted) throw new BadRequestException({ error: 'BAD_REQUEST', errorCode: 'MFA_SETUP_REQUIRED', message: 'MFA setup must be initiated before verification' });
      } else if (!state.mfaEnabled || !state.mfaSecretEncrypted) {
        throw new BadRequestException({ error: 'BAD_REQUEST', errorCode: 'MFA_NOT_ENABLED', message: 'MFA is not currently enabled' });
      }
      this.verifyEncryptedSecret(state, validCode);
      const isEnable = mode === 'enable';
      const result = isEnable
        ? await this.mfaRepository.enableUserMfa(manager, validActorId)
        : (await this.mfaRepository.disableUserMfa(manager, validActorId)) ? { enrolledAt: null } : null;
      if (!result) throw new AdminSettingsSecurityNotFoundException('User account not found');
      await this.mfaRepository.writeMfaAuditLog(manager, {
        libraryId: this.normalizeLibraryId(libraryId), actorId: validActorId, actorRole: actorRole.trim() || 'ADMIN',
        operation: isEnable ? 'MFA_ENABLED' : 'MFA_DISABLED', requestId, oldMfaEnabled: !isEnable, newMfaEnabled: isEnable,
      });
      return this.ok(isEnable ? 'ADMIN.SETTINGS_SECURITY_MFA_ENABLED' : 'ADMIN.SETTINGS_SECURITY_MFA_DISABLED', { enabled: isEnable, enrolledAt: result.enrolledAt }, requestId);
    };
    return this.assertDb().transaction(apply);
  }

  private ok<T>(message: string, data: T, requestId = randomUUID()): ApiSuccess<T> {
    return { success: true, message, data, requestId, statusCode: HttpStatus.OK };
  }

  /** Returns MFA status for verified actor; reports keyConfigured=false with 200 if key is unset/invalid. */
  async getStatus(actorId?: string): Promise<ApiSuccess<AdminSettingsMfaStatusResult>> {
    const validActorId = this.assertActorId(actorId);
    const state = await this.mfaRepository.getUserMfaState(this.assertDb().manager, validActorId);
    if (!state) throw new AdminSettingsSecurityNotFoundException('User account not found');
    return this.ok('ADMIN.SETTINGS_SECURITY_MFA_STATUS_RETRIEVED', {
      enabled: state.mfaEnabled, enrolledAt: state.mfaEnrolledAt, keyConfigured: this.checkEncryptionKey(false),
    });
  }

  /** Generates and persists an encrypted pending TOTP secret; fails closed with 503 if encryption key is absent. */
  async setup(actorId?: string, issuer = 'LibraryOS'): Promise<ApiSuccess<AdminSettingsMfaSetupResult>> {
    const validActorId = this.assertActorId(actorId);
    this.checkEncryptionKey(true);
    const safeIssuer = issuer.trim() || 'LibraryOS';
    return this.assertDb().transaction(async (manager) => {
      const state = await this.mfaRepository.getUserMfaState(manager, validActorId, true);
      if (!state) throw new AdminSettingsSecurityNotFoundException('User account not found');
      if (state.mfaEnabled) throw new ConflictException({ error: 'CONFLICT', errorCode: 'MFA_ALREADY_ENABLED', message: 'MFA is already enabled for this account' });
      const secret = generateTotpSecret();
      const saved = await this.mfaRepository.savePendingMfaSecret(manager, validActorId, encryptMfaSecret(secret));
      if (!saved) throw new AdminSettingsSecurityNotFoundException('User account not found');
      return this.ok('ADMIN.SETTINGS_SECURITY_MFA_SETUP_CREATED', {
        otpauthUri: buildTotpOtpAuthUri({ issuer: safeIssuer, accountName: state.email, secret }),
        secretMasked: maskTotpSecret(secret),
        manualEntryKey: secret,
      });
    });
  }

  /** Verifies a 6-digit TOTP code against pending secret, enables MFA, and appends non-secret audit log. */
  verifyAndEnable(actorId?: string, code?: unknown, libraryId?: string, actorRole = 'ADMIN'): Promise<ApiSuccess<AdminSettingsMfaToggleResult>> {
    return this.runToggleTx(actorId, code, libraryId, actorRole, 'enable');
  }

  /** Verifies a 6-digit TOTP code, disables MFA, clears encrypted secret, and appends non-secret audit log. */
  disable(actorId?: string, code?: unknown, libraryId?: string, actorRole = 'ADMIN'): Promise<ApiSuccess<AdminSettingsMfaToggleResult>> {
    return this.runToggleTx(actorId, code, libraryId, actorRole, 'disable');
  }
}
