// RESPONSIBILITY: Service orchestrating tenant- and branch-scoped security settings, MFA, sessions, and passwords.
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
  hashScryptPassword,
  resolveScopedSecurityBranch,
  resolveSecurityRequestId,
  runSecurityOp,
  toSecurityUuidOrNull,
  verifyScryptPassword,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-guard.helper.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSettingsSecurityOverviewDomain } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';
import type { UpdateManagerSecurityPolicyDto } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';
import type { ManagerSecurityActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-types/manager-settings-security.types.js';

/** Orchestrates manager security policy, MFA enrollment, session revocation, and password rotation. */
@Injectable()
export class ManagerSettingsSecurityService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerSettingsSecurityRepository,
  ) {}

  async getSecurityOverview(
    libraryId?: string,
    branchId?: string,
    actor: ManagerSecurityActorContext = {},
    limit?: number,
    offset?: number,
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain>> {
    const validLibraryId = assertSecurityUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedSecurityBranch(branchId, actor);
    const validActorId = toSecurityUuidOrNull(actor.actorId) ?? undefined;
    const validSessionId = toSecurityUuidOrNull(actor.sessionId) ?? undefined;
    const ds = assertSecurityDb(this.dataSource);

    return runSecurityOp(async () => {
      const data = await this.repository.getSecurityOverview(ds.manager, validLibraryId, scopedBranchId, validActorId, validSessionId, limit, offset);
      return { success: true, message: 'MANAGER.SECURITY.OVERVIEW_LOADED', data, requestId: resolveSecurityRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async updateSecurityPolicy(
    libraryId: string | undefined,
    dto: UpdateManagerSecurityPolicyDto,
    actor: ManagerSecurityActorContext = {},
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain>> {
    const validLibraryId = assertSecurityUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedSecurityBranch(dto.branchId, actor);
    const normalizedActor: ManagerSecurityActorContext = {
      ...actor,
      actorId: toSecurityUuidOrNull(actor.actorId) ?? undefined,
      sessionId: toSecurityUuidOrNull(actor.sessionId) ?? undefined,
    };
    const ds = assertSecurityDb(this.dataSource);

    return runSecurityOp(async () => {
      const data = await ds.transaction((em) => this.repository.updateSecurityPolicy(em, validLibraryId, dto, scopedBranchId, normalizedActor));
      return { success: true, message: 'MANAGER.SECURITY.POLICY_UPDATED', data, requestId: resolveSecurityRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async revokeSession(
    libraryId: string | undefined,
    actor: ManagerSecurityActorContext,
    sessionId: string,
  ): Promise<ApiSuccess<{ revokedSessionId: string }>> {
    const validLibraryId = assertSecurityUuid(libraryId, 'libraryId');
    const validUserId = toSecurityUuidOrNull(actor.actorId);
    if (!validUserId) throw new ManagerSettingsSecurityUnauthorizedException('AUTH.ACTOR.MISSING');
    const validSessionId = assertSecurityUuid(sessionId, 'sessionId');
    const ds = assertSecurityDb(this.dataSource);

    return runSecurityOp(async () => {
      const result = await ds.transaction((em) => this.repository.revokeSession(em, validLibraryId, actor, validUserId, validSessionId));
      if (!result) throw new ManagerSettingsSecurityNotFoundException('Active session not found or already revoked');
      await this.repository.invalidateSessionAfterCommit(validUserId, validSessionId);
      return { success: true, message: 'MANAGER.SECURITY.SESSION_REVOKED', data: result, requestId: resolveSecurityRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async revokeOtherSessions(
    libraryId: string | undefined,
    actor: ManagerSecurityActorContext,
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
    libraryId: string | undefined,
    actor: ManagerSecurityActorContext,
    rawInput: unknown,
  ): Promise<ApiSuccess<{ updated: boolean; mustChangePassword: boolean }>> {
    const validLibraryId = assertSecurityUuid(libraryId, 'libraryId');
    const validUserId = toSecurityUuidOrNull(actor.actorId);
    if (!validUserId) throw new ManagerSettingsSecurityUnauthorizedException('AUTH.ACTOR.MISSING');
    const parsed = ManagerChangePasswordSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ManagerSettingsSecurityValidationException(parsed.error.issues[0]?.message ?? 'Invalid password payload');
    }
    const ds = assertSecurityDb(this.dataSource);

    return runSecurityOp(async () => {
      await ds.transaction(async (manager) => {
        const user = await this.repository.lockUserForPasswordUpdate(manager, validUserId);
        if (!user || !user.password_hash || !verifyScryptPassword(parsed.data.currentPassword, user.password_hash)) {
          throw new ManagerSettingsSecurityValidationException('Current password is incorrect');
        }
        await this.repository.updateUserPassword(manager, validLibraryId, actor, validUserId, hashScryptPassword(parsed.data.newPassword));
      });
      await this.repository.invalidateUserAfterCommit(validUserId);
      return { success: true, message: 'MANAGER.SECURITY.PASSWORD_UPDATED', data: { updated: true, mustChangePassword: false }, requestId: resolveSecurityRequestId(actor), statusCode: HttpStatus.OK };
    });
  }
}
