// RESPONSIBILITY: Service orchestrating tenant- and branch-scoped security policy, real 2-step TOTP MFA, safe session revocation, and async scrypt passwords.
// FLOW: controllers -> ManagerSettingsSecurityService -> guard helper | ManagerSettingsSecurityRepository

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerSettingsSecurityNotFoundException,
  ManagerSettingsSecurityUnauthorizedException,
  ManagerSettingsSecurityValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-exceptions/manager-settings-security.exceptions.js';
import { ManagerSettingsSecurityRepository } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security.repository.js';
import {
  ManagerChangePasswordSchema,
  assertSecurityDb,
  assertSecurityUuid,
  hashScryptPasswordAsync,
  resolveScopedSecurityBranch,
  resolveSecurityRequestId,
  runSecurityOp,
  toSecurityUuidOrNull,
  verifyScryptPasswordAsync,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-guard.helper.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSettingsSecurityOverviewDomain } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';
import type {
  DisableManagerMfaDto,
  UpdateManagerSecurityPolicyDto,
  VerifyManagerMfaDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';
import type { ManagerSecurityActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-types/manager-settings-security.types.js';

/** Orchestrates manager security policy, self-service MFA enrollment, session revocation, and password rotation. */
@Injectable()
export class ManagerSettingsSecurityService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerSettingsSecurityRepository,
  ) {}

  async getSecurityOverview(
    libraryId?: string, branchId?: string, actor: ManagerSecurityActorContext = {}, limit?: number, offset?: number, sessionLimit?: number, sessionOffset?: number,
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain>> {
    const validLibraryId = assertSecurityUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedSecurityBranch(branchId, actor);
    const validActorId = toSecurityUuidOrNull(actor.actorId) ?? undefined;
    const validSessionId = toSecurityUuidOrNull(actor.sessionId) ?? undefined;
    const ds = assertSecurityDb(this.dataSource);
    return runSecurityOp(async () => ({
      success: true, message: 'MANAGER.SECURITY.OVERVIEW_LOADED',
      data: await this.repository.getSecurityOverview(ds.manager, validLibraryId, scopedBranchId, validActorId, validSessionId, limit, offset, sessionLimit, sessionOffset),
      requestId: resolveSecurityRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async updateSecurityPolicy(
    libraryId: string | undefined, dto: UpdateManagerSecurityPolicyDto, actor: ManagerSecurityActorContext = {},
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain>> {
    const validLibraryId = assertSecurityUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedSecurityBranch(dto.branchId, actor);
    const normalizedActor: ManagerSecurityActorContext = {
      ...actor,
      actorId: toSecurityUuidOrNull(actor.actorId) ?? undefined,
      sessionId: toSecurityUuidOrNull(actor.sessionId) ?? undefined,
    };
    const ds = assertSecurityDb(this.dataSource);
    return runSecurityOp(async () => ({
      success: true, message: 'MANAGER.SECURITY.POLICY_UPDATED',
      data: await ds.transaction((em) => this.repository.updateSecurityPolicy(em, validLibraryId, dto, scopedBranchId, normalizedActor)),
      requestId: resolveSecurityRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async setupMfa(
    libraryId: string | undefined, actor: ManagerSecurityActorContext,
  ): Promise<ApiSuccess<{ secretKey: string; qrPayload: string }>> {
    assertSecurityUuid(libraryId, 'libraryId');
    const validUserId = toSecurityUuidOrNull(actor.actorId);
    if (!validUserId) throw new ManagerSettingsSecurityUnauthorizedException('AUTH.ACTOR.MISSING');
    const ds = assertSecurityDb(this.dataSource);
    return runSecurityOp(async () => ({
      success: true, message: 'MANAGER.SECURITY.MFA_SETUP_STARTED',
      data: await ds.transaction((em) => this.repository.setupActorMfa(em, validUserId)),
      requestId: resolveSecurityRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async verifyMfa(
    libraryId: string | undefined, actor: ManagerSecurityActorContext, dto: VerifyManagerMfaDto,
  ): Promise<ApiSuccess<{ enabled: boolean; backupCodes: string[] }>> {
    const validLibraryId = assertSecurityUuid(libraryId, 'libraryId');
    const validUserId = toSecurityUuidOrNull(actor.actorId);
    if (!validUserId) throw new ManagerSettingsSecurityUnauthorizedException('AUTH.ACTOR.MISSING');
    const ds = assertSecurityDb(this.dataSource);
    return runSecurityOp(async () => {
      const backupCodes = await ds.transaction((em) => this.repository.enableActorMfa(em, validLibraryId, actor, validUserId, dto.totpCode));
      if (!backupCodes) throw new ManagerSettingsSecurityNotFoundException('User account not found');
      await this.repository.invalidateUserAfterCommit(validUserId);
      return { success: true, message: 'MANAGER.SECURITY.MFA_ENABLED', data: { enabled: true, backupCodes }, requestId: resolveSecurityRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async disableMfa(
    libraryId: string | undefined, actor: ManagerSecurityActorContext, dto: DisableManagerMfaDto,
  ): Promise<ApiSuccess<{ enabled: boolean }>> {
    const validLibraryId = assertSecurityUuid(libraryId, 'libraryId');
    const validUserId = toSecurityUuidOrNull(actor.actorId);
    if (!validUserId) throw new ManagerSettingsSecurityUnauthorizedException('AUTH.ACTOR.MISSING');
    const ds = assertSecurityDb(this.dataSource);
    return runSecurityOp(async () => {
      const ok = await ds.transaction((em) => this.repository.disableActorMfa(em, validLibraryId, actor, validUserId, dto.totpCode));
      if (!ok) throw new ManagerSettingsSecurityNotFoundException('User account not found');
      await this.repository.invalidateUserAfterCommit(validUserId);
      return { success: true, message: 'MANAGER.SECURITY.MFA_DISABLED', data: { enabled: false }, requestId: resolveSecurityRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async revokeSession(
    libraryId: string | undefined, actor: ManagerSecurityActorContext, sessionId: string,
  ): Promise<ApiSuccess<{ revokedSessionId: string }>> {
    const validLibraryId = assertSecurityUuid(libraryId, 'libraryId');
    const validUserId = toSecurityUuidOrNull(actor.actorId);
    if (!validUserId) throw new ManagerSettingsSecurityUnauthorizedException('AUTH.ACTOR.MISSING');
    const validSessionId = assertSecurityUuid(sessionId, 'sessionId');
    const validCurrentId = toSecurityUuidOrNull(actor.sessionId) ?? undefined;
    const ds = assertSecurityDb(this.dataSource);
    return runSecurityOp(async () => {
      const result = await ds.transaction((em) =>
        this.repository.revokeSession(em, validLibraryId, { ...actor, sessionId: validCurrentId }, validUserId, validSessionId),
      );
      if (!result) throw new ManagerSettingsSecurityNotFoundException('Active session not found or already revoked');
      await this.repository.invalidateSessionAfterCommit(validUserId, validSessionId);
      return { success: true, message: 'MANAGER.SECURITY.SESSION_REVOKED', data: result, requestId: resolveSecurityRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async revokeOtherSessions(
    libraryId: string | undefined, actor: ManagerSecurityActorContext,
  ): Promise<ApiSuccess<{ revokedCount: number }>> {
    const validLibraryId = assertSecurityUuid(libraryId, 'libraryId');
    const validUserId = toSecurityUuidOrNull(actor.actorId);
    if (!validUserId) throw new ManagerSettingsSecurityUnauthorizedException('AUTH.ACTOR.MISSING');
    const validCurrentId = toSecurityUuidOrNull(actor.sessionId) ?? undefined;
    const ds = assertSecurityDb(this.dataSource);
    return runSecurityOp(async () => {
      const result = await ds.transaction((em) => this.repository.revokeOtherSessions(em, validLibraryId, actor, validUserId, validCurrentId));
      if (result.revokedCount > 0) await this.repository.invalidateUserAfterCommit(validUserId);
      return { success: true, message: 'MANAGER.SECURITY.OTHER_SESSIONS_REVOKED', data: result, requestId: resolveSecurityRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async changePassword(
    libraryId: string | undefined, actor: ManagerSecurityActorContext, rawInput: unknown,
  ): Promise<ApiSuccess<{ updated: boolean; mustChangePassword: boolean; revokedSessionsCount: number }>> {
    const validLibraryId = assertSecurityUuid(libraryId, 'libraryId');
    const validUserId = toSecurityUuidOrNull(actor.actorId);
    if (!validUserId) throw new ManagerSettingsSecurityUnauthorizedException('AUTH.ACTOR.MISSING');
    const parsed = ManagerChangePasswordSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ManagerSettingsSecurityValidationException(parsed.error.issues[0]?.message ?? 'Invalid password payload');
    }
    const validCurrentId = toSecurityUuidOrNull(actor.sessionId) ?? undefined;
    const ds = assertSecurityDb(this.dataSource);
    return runSecurityOp(async () => {
      let revokedSessionsCount = 0;
      await ds.transaction(async (manager) => {
        const policy = await this.repository.getPlatformPasswordPolicy(manager);
        if (parsed.data.newPassword.length < policy.minLength) {
          throw new ManagerSettingsSecurityValidationException(`New password must be at least ${policy.minLength} characters per platform security policy`);
        }
        if (policy.requireUpper && !/[A-Z]/.test(parsed.data.newPassword)) {
          throw new ManagerSettingsSecurityValidationException('New password must include an uppercase letter');
        }
        if (policy.requireLower && !/[a-z]/.test(parsed.data.newPassword)) {
          throw new ManagerSettingsSecurityValidationException('New password must include a lowercase letter');
        }
        if (policy.requireNumbers && !/[0-9]/.test(parsed.data.newPassword)) {
          throw new ManagerSettingsSecurityValidationException('New password must include a number');
        }
        if (policy.requireSymbol && !/[^A-Za-z0-9]/.test(parsed.data.newPassword)) {
          throw new ManagerSettingsSecurityValidationException('New password must include a special character');
        }
        const user = await this.repository.lockUserForPasswordUpdate(manager, validUserId);
        if (!user || !user.password_hash || !(await verifyScryptPasswordAsync(parsed.data.currentPassword, user.password_hash))) {
          throw new ManagerSettingsSecurityValidationException('Current password is incorrect');
        }
        const newHash = await hashScryptPasswordAsync(parsed.data.newPassword);
        revokedSessionsCount = await this.repository.updateUserPassword(manager, validLibraryId, { ...actor, sessionId: validCurrentId }, validUserId, newHash);
      });
      await this.repository.invalidateUserAfterCommit(validUserId);
      return {
        success: true, message: 'MANAGER.SECURITY.PASSWORD_UPDATED',
        data: { updated: true, mustChangePassword: false, revokedSessionsCount },
        requestId: resolveSecurityRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }
}
