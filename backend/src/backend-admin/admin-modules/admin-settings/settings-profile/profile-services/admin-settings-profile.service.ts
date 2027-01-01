// RESPONSIBILITY: Service orchestrating admin profile settings queries, password changes, session revocation, audit logs, and outbox events.
// FLOW: AdminSettingsProfileCommandController | AdminSettingsProfileQueryController -> AdminSettingsProfileService -> Repositories | Mapper

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  isCorePasswordReused,
  loadCorePlatformPasswordPolicy,
  validateCorePasswordComplexity,
} from '@/core/security/core-password-policy.helper.js';

import { ADMIN_SETTINGS_PROFILE_EVENTS } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile-events.constants.js';
import {
  ADMIN_SETTINGS_PROFILE_DEFAULT_CURRENCY,
  ADMIN_SETTINGS_PROFILE_DEFAULT_TIMEZONE,
  ADMIN_SETTINGS_PROFILE_MESSAGES,
  ADMIN_SETTINGS_PROFILE_UUID_RE,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';
import {
  deriveProfileInitials,
  extractPgErrorCode,
  hashScryptPassword,
  verifyScryptPassword,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile-password.helper.js';
import {
  AdminSettingsProfileChangePasswordDto,
  AdminSettingsProfileUpdateAccountDto,
  AdminSettingsProfileUpdateRequestDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-update-request.dto.js';
import {
  AdminSettingsProfileConflictException,
  AdminSettingsProfileDatabaseUnavailableException,
  AdminSettingsProfileNotFoundException,
  AdminSettingsProfileTransactionFailedException,
  AdminSettingsProfileUnauthorizedException,
  AdminSettingsProfileValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-exceptions/admin-settings-profile.exceptions.js';
import { AdminSettingsProfileMapper } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile.mapper.js';
import { AdminSettingsProfileReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-read.repository.js';
import { AdminSettingsProfileSubscriptionRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-subscription.repository.js';
import { AdminSettingsProfileWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-write.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminSettingsProfileLoginHistoryDomain,
  AdminSettingsProfileSessionDomain,
  AdminSettingsProfileSignedInAccountDomain,
  AdminSettingsProfileSubscriptionDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';
import type { AdminSettingsProfileResponseDto } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-response.dto.js';
import type { AdminSettingsProfileActor } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-types/admin-settings-profile.types.js';

@Injectable()
export class AdminSettingsProfileService {
  private readonly logger = new Logger(AdminSettingsProfileService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminSettingsProfileReadRepository,
    private readonly writeRepository: AdminSettingsProfileWriteRepository,
    private readonly mapper: AdminSettingsProfileMapper,
    private readonly subscriptionRepository: AdminSettingsProfileSubscriptionRepository,
  ) {}

  private assertUuid(value: string | undefined, message: string, field: string): string {
    const trimmed = value?.trim();
    if (!trimmed || !ADMIN_SETTINGS_PROFILE_UUID_RE.test(trimmed)) throw new AdminSettingsProfileValidationException(message, { [field]: [message] });
    return trimmed.toLowerCase();
  }
  private assertLibraryId(libraryId?: string): string { return this.assertUuid(libraryId, 'Valid x-library-id UUID header is required', 'libraryId'); }
  private optionalLibraryId(libraryId?: string): string | null {
    const trimmed = libraryId?.trim();
    return trimmed && ADMIN_SETTINGS_PROFILE_UUID_RE.test(trimmed) ? trimmed.toLowerCase() : null;
  }
  private assertActor(actor?: AdminSettingsProfileActor): { actorId: string; actorRole: string } {
    const actorId = actor?.actorId?.trim();
    if (!actorId || !ADMIN_SETTINGS_PROFILE_UUID_RE.test(actorId)) throw new AdminSettingsProfileUnauthorizedException();
    return { actorId: actorId.toLowerCase(), actorRole: actor?.actorRole?.trim() || 'ADMIN' };
  }
  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminSettingsProfileDatabaseUnavailableException();
    return this.dataSource;
  }
  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractPgErrorCode(err);
    if (code === '23505') throw new AdminSettingsProfileConflictException('Profile settings record conflict');
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') {
      throw new AdminSettingsProfileValidationException('Invalid database input or reference constraint');
    }
    const errName = err instanceof Error ? err.name : 'UnknownError';
    this.logger.error(`SETTINGS_PROFILE_DB_ERROR code=${code || 'NONE'} name=${errName}`);
    throw new AdminSettingsProfileTransactionFailedException();
  }

  private ok<T>(message: string, data: T, requestId = randomUUID()): ApiSuccess<T> { return { success: true, message, data, requestId, statusCode: HttpStatus.OK }; }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown, fallbackMessage: string): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminSettingsProfileValidationException(fallbackMessage);
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length === 0) return dto;
    const validationErrors: Record<string, string[]> = {};
    for (const err of errors) validationErrors[err.property] = Object.values(err.constraints ?? {});
    throw new AdminSettingsProfileValidationException('Validation failed', validationErrors);
  }

  private async recordMutation(
    manager: EntityManager,
    params: {
      libraryId: string | null;
      actor: { actorId: string; actorRole: string };
      eventType: string;
      resourceType: string;
      resourceId: string;
      requestId: string;
      oldValue?: Record<string, unknown> | null;
      newValue: Record<string, unknown>;
      payload: Record<string, unknown>;
    },
  ): Promise<void> {
    await this.writeRepository.writeAuditLog(manager, {
      libraryId: params.libraryId, actorId: params.actor.actorId, actorRole: params.actor.actorRole,
      operation: params.eventType, resourceType: params.resourceType, resourceId: params.resourceId,
      requestId: params.requestId, oldValue: params.oldValue ?? null, newValue: params.newValue,
    });
    await this.writeRepository.writeOutboxEvent(manager, {
      eventType: params.eventType, aggregateId: params.resourceId, payload: params.payload,
    });
  }

  /** Fetches active tenant profile settings with library metadata fallback and optional signed-in user identity. */
  async getProfile(libraryId?: string, actor?: AdminSettingsProfileActor): Promise<ApiSuccess<AdminSettingsProfileResponseDto>> {
    const validLibraryId = this.assertLibraryId(libraryId);
    const ds = this.assertDb();
    try {
      const domain = await this.readRepository.findByLibraryId(ds.manager, validLibraryId);
      const actorId = actor?.actorId?.trim();
      const signedInAccount = actorId && ADMIN_SETTINGS_PROFILE_UUID_RE.test(actorId) && typeof this.readRepository.findSignedInAccount === 'function'
        ? await this.readRepository.findSignedInAccount(ds.manager, actorId.toLowerCase(), actor?.actorRole)
        : null;
      const lib = typeof this.readRepository.findLibraryFallback === 'function'
        ? await this.readRepository.findLibraryFallback(ds.manager, validLibraryId)
        : null;
      if (domain) {
        const dto = this.mapper.toResponseDto(domain);
        const libraryName = (lib?.name ?? '').trim() || dto.libraryName;
        const contactEmail = (lib?.contact_email ?? '').trim() || dto.contactEmail;
        const contactPhone = (lib?.contact_phone ?? '').trim() || dto.contactPhone;
        const businessTimezone = (lib?.timezone ?? '').trim() || dto.businessTimezone;
        const initials = libraryName !== dto.libraryName ? deriveProfileInitials(libraryName) : dto.initials;
        return this.ok(ADMIN_SETTINGS_PROFILE_MESSAGES.RETRIEVED, {
          ...dto,
          libraryName,
          initials,
          contactEmail,
          contactPhone,
          businessTimezone,
          ...(signedInAccount ? { signedInAccount } : {}),
        });
      }
      const libraryName = (lib?.name ?? 'Library Admin').trim() || 'Library Admin';
      return this.ok(ADMIN_SETTINGS_PROFILE_MESSAGES.RETRIEVED, {
        id: validLibraryId, libraryId: validLibraryId, libraryName, initials: deriveProfileInitials(libraryName),
        contactEmail: lib?.contact_email ?? '—', contactPhone: lib?.contact_phone ?? '—',
        businessTimezone: (lib?.timezone ?? '').trim() || ADMIN_SETTINGS_PROFILE_DEFAULT_TIMEZONE, currencyCode: ADMIN_SETTINGS_PROFILE_DEFAULT_CURRENCY, logoUrl: null, bio: null, licenseKey: null,
        saasSubscriptionStatus: 'ACTIVE', saasPlanId: null, saasSubscriptionId: null,
        platformConfigDefaultId: null, updatedAt: new Date().toISOString(), ...(signedInAccount ? { signedInAccount } : {}),
      });
    } catch (err) { this.mapPgError(err); }
  }

  /** Updates tenant profile settings atomically with FOR UPDATE lock, audit log, and outbox event. */
  async updateProfile(
    libraryId: string | undefined,
    rawInput: unknown,
    actor?: AdminSettingsProfileActor,
  ): Promise<ApiSuccess<AdminSettingsProfileResponseDto>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertLibraryId(libraryId);
    const dto = this.validateDto(AdminSettingsProfileUpdateRequestDto, rawInput, 'Invalid profile update payload');
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const needsFallback = !dto.libraryName || !(dto.contactEmail ?? dto.email) || !(dto.contactPhone ?? dto.phone);
      const libFallback = needsFallback && typeof this.readRepository.findLibraryFallback === 'function'
        ? await this.readRepository.findLibraryFallback(ds.manager, validLibraryId)
        : null;
      return await ds.transaction(async (manager) => {
        const existing = await this.readRepository.findForUpdate(manager, validLibraryId);
        const libraryName = (dto.libraryName ?? existing?.libraryName ?? libFallback?.name ?? '').trim();
        const contactEmail = (dto.contactEmail ?? dto.email ?? existing?.contactEmail ?? libFallback?.contact_email ?? '').trim().toLowerCase();
        const contactPhone = (dto.contactPhone ?? dto.phone ?? existing?.contactPhone ?? libFallback?.contact_phone ?? '').replace(/\s+/g, '');
        if (!libraryName || !contactEmail || !contactPhone) {
          throw new AdminSettingsProfileValidationException('libraryName, contactEmail, and contactPhone are required');
        }
        const derivedInitials = deriveProfileInitials(libraryName);
        const initials = dto.initials !== undefined
          ? dto.initials.trim()
          : (libraryName !== existing?.libraryName ? derivedInitials : (existing?.initials ?? derivedInitials));
        const updated = await this.writeRepository.upsertProfile(manager, {
          libraryId: validLibraryId, libraryName, contactEmail, contactPhone,
          businessTimezone: (dto.businessTimezone ?? existing?.businessTimezone ?? ADMIN_SETTINGS_PROFILE_DEFAULT_TIMEZONE).trim(),
          currencyCode: dto.currencyCode ?? existing?.currencyCode ?? ADMIN_SETTINGS_PROFILE_DEFAULT_CURRENCY, initials,
          logoUrl: dto.logoUrl !== undefined ? dto.logoUrl.trim() : existing?.logoUrl,
          bio: dto.bio !== undefined ? dto.bio.trim() : existing?.bio,
        });
        await this.recordMutation(manager, {
          libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_SETTINGS_PROFILE_EVENTS.UPDATED,
          resourceType: 'admin_profile_settings', resourceId: updated.id, requestId,
          oldValue: existing ? { libraryName: existing.libraryName, businessTimezone: existing.businessTimezone, currencyCode: existing.currencyCode } : null,
          newValue: { libraryName: updated.libraryName, businessTimezone: updated.businessTimezone, currencyCode: updated.currencyCode, initials: updated.initials },
          payload: { libraryId: validLibraryId, profileId: updated.id, actorId: verifiedActor.actorId, requestId },
        });
        return this.ok(ADMIN_SETTINGS_PROFILE_MESSAGES.UPDATED, this.mapper.toResponseDto(updated), requestId);
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Updates the signed-in admin's personal display name in MASTER_DB public.users (separate from library profile). */
  async updateAccount(
    actor: AdminSettingsProfileActor | undefined,
    rawInput: unknown,
    libraryId?: string,
  ): Promise<ApiSuccess<AdminSettingsProfileSignedInAccountDomain>> {
    const verifiedActor = this.assertActor(actor);
    const dto = this.validateDto(AdminSettingsProfileUpdateAccountDto, rawInput, 'Invalid account update payload');
    const displayName = dto.displayName.trim();
    if (displayName.length < 2) {
      throw new AdminSettingsProfileValidationException('Account name must be at least 2 characters', {
        displayName: ['Account name must be at least 2 characters'],
      });
    }
    const ds = this.assertDb();
    const requestId = randomUUID();
    const scopedLibraryId = this.optionalLibraryId(libraryId);
    try {
      const response = await ds.transaction(async (manager) => {
        const updated = await this.writeRepository.updateUserDisplayName(manager, verifiedActor.actorId, displayName);
        await this.recordMutation(manager, {
          libraryId: scopedLibraryId, actor: verifiedActor, eventType: ADMIN_SETTINGS_PROFILE_EVENTS.ACCOUNT_UPDATED,
          resourceType: 'users', resourceId: verifiedActor.actorId, requestId,
          newValue: { displayName: updated.display_name ?? displayName },
          payload: { userId: verifiedActor.actorId, libraryId: scopedLibraryId, displayName: updated.display_name ?? displayName, requestId },
        });
        return this.ok(ADMIN_SETTINGS_PROFILE_MESSAGES.ACCOUNT_UPDATED, {
          id: updated.id,
          displayName: updated.display_name ?? displayName,
          email: updated.email ?? null,
          username: updated.username ?? null,
          role: verifiedActor.actorRole,
        }, requestId);
      });
      await this.writeRepository.invalidateUserAuthCache?.(verifiedActor.actorId);
      return response;
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Changes authenticated admin password atomically with scrypt verification, audit log, and outbox event. */
  async changePassword(
    actor: AdminSettingsProfileActor | undefined,
    rawInput: unknown,
    libraryId?: string,
  ): Promise<ApiSuccess<{ updated: boolean; mustChangePassword: boolean }>> {
    const verifiedActor = this.assertActor(actor);
    const dto = this.validateDto(AdminSettingsProfileChangePasswordDto, rawInput, 'Invalid password payload');
    if (dto.newPassword !== dto.confirmPassword) {
      throw new AdminSettingsProfileValidationException('New password and confirm password do not match', { confirmPassword: ['New password and confirm password do not match'] });
    }
    if (dto.newPassword === dto.currentPassword) {
      throw new AdminSettingsProfileValidationException('New password must be different from current password', { newPassword: ['New password must be different from current password'] });
    }
    const ds = this.assertDb();
    const requestId = randomUUID();
    const scopedLibraryId = this.optionalLibraryId(libraryId);
    try {
      const response = await ds.transaction(async (manager) => {
        const user = await this.readRepository.findUserForPasswordChange(manager, verifiedActor.actorId);
        if (!user || !user.password_hash || !verifyScryptPassword(dto.currentPassword, user.password_hash)) {
          throw new AdminSettingsProfileValidationException('Current password is incorrect', { currentPassword: ['Current password is incorrect'] });
        }
        const policy = await loadCorePlatformPasswordPolicy(manager);
        const policyViolation = validateCorePasswordComplexity(dto.newPassword, policy);
        if (policyViolation) {
          throw new AdminSettingsProfileValidationException(policyViolation, { newPassword: [policyViolation] });
        }
        if (await isCorePasswordReused(manager, verifiedActor.actorId, dto.newPassword, user.password_hash, policy.preventHistoryCount)) {
          const msg = `New password cannot match your current password or any of your last ${policy.preventHistoryCount} passwords`;
          throw new AdminSettingsProfileValidationException(msg, { newPassword: [msg] });
        }
        const rawSid = actor?.sessionId;
        const exceptSessionId = typeof rawSid === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawSid)
          ? rawSid
          : undefined;
        await this.writeRepository.updateUserPassword(manager, verifiedActor.actorId, hashScryptPassword(dto.newPassword), exceptSessionId, user.password_hash, policy.preventHistoryCount);
        await this.recordMutation(manager, {
          libraryId: scopedLibraryId, actor: verifiedActor, eventType: ADMIN_SETTINGS_PROFILE_EVENTS.PASSWORD_CHANGED,
          resourceType: 'users', resourceId: verifiedActor.actorId, requestId,
          newValue: { mustChangePassword: false },
          payload: { userId: verifiedActor.actorId, libraryId: scopedLibraryId, mustChangePassword: false, requestId },
        });
        return this.ok(ADMIN_SETTINGS_PROFILE_MESSAGES.PASSWORD_UPDATED, { updated: true, mustChangePassword: false }, requestId);
      });
      await this.writeRepository.invalidateUserAuthCache?.(verifiedActor.actorId);
      return response;
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists active device sessions for the authenticated admin user. */
  async listSessions(userId?: string, currentSessionId?: string): Promise<ApiSuccess<AdminSettingsProfileSessionDomain[]>> {
    const { actorId } = this.assertActor({ actorId: userId });
    const ds = this.assertDb();
    try {
      return this.ok(ADMIN_SETTINGS_PROFILE_MESSAGES.SESSIONS_LISTED, await this.readRepository.listUserSessions(ds.manager, actorId, currentSessionId));
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Revokes a session owned by the authenticated user atomically with audit log and outbox event. */
  async revokeSession(actor: AdminSettingsProfileActor | undefined, sessionId: string, libraryId?: string): Promise<ApiSuccess<{ id: string }>> {
    const verifiedActor = this.assertActor(actor);
    const trimmedSessionId = this.assertUuid(sessionId, 'Valid sessionId UUID is required', 'sessionId');
    if (actor?.sessionId && actor.sessionId.trim().toLowerCase() === trimmedSessionId) {
      throw new AdminSettingsProfileConflictException('Cannot revoke your current active session. Use Sign Out instead.');
    }
    const ds = this.assertDb();
    const requestId = randomUUID();
    const scopedLibraryId = this.optionalLibraryId(libraryId);
    try {
      return await ds.transaction(async (manager) => {
        const revoked = await this.writeRepository.revokeUserSession(manager, verifiedActor.actorId, trimmedSessionId);
        if (!revoked) throw new AdminSettingsProfileNotFoundException();
        await this.recordMutation(manager, {
          libraryId: scopedLibraryId, actor: verifiedActor, eventType: ADMIN_SETTINGS_PROFILE_EVENTS.SESSION_REVOKED,
          resourceType: 'user_sessions', resourceId: revoked.id, requestId,
          newValue: { status: 'REVOKED' },
          payload: { userId: verifiedActor.actorId, sessionId: revoked.id, libraryId: scopedLibraryId, requestId },
        });
        return this.ok(ADMIN_SETTINGS_PROFILE_MESSAGES.SESSION_REVOKED, revoked, requestId);
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists recent authentication history for the authenticated admin user. */
  async listLoginHistory(userId?: string): Promise<ApiSuccess<AdminSettingsProfileLoginHistoryDomain[]>> {
    const { actorId } = this.assertActor({ actorId: userId });
    const ds = this.assertDb();
    try {
      return this.ok(ADMIN_SETTINGS_PROFILE_MESSAGES.HISTORY_LISTED, await this.readRepository.listUserLoginHistory(ds.manager, actorId));
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Retrieves active SaaS subscription summary and real tenant quota usage. */
  async getSubscription(libraryId?: string): Promise<ApiSuccess<AdminSettingsProfileSubscriptionDomain>> {
    const validLibraryId = this.assertLibraryId(libraryId);
    const ds = this.assertDb();
    try {
      return this.ok(ADMIN_SETTINGS_PROFILE_MESSAGES.SUBSCRIPTION_RETRIEVED, await this.subscriptionRepository.findSubscriptionSummary(ds.manager, validLibraryId));
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
