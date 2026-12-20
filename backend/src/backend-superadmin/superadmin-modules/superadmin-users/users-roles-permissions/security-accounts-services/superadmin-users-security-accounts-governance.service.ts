// RESPONSIBILITY: Application service for users-security-accounts (lock/unlock, temp elevation, password reset, MFA reset, session revocation); owns no SQL.
// FLOW: SuperadminUsersSecurityAccountsController -> SuperadminUsersSecurityAccountsGovernanceService -> SecurityAccountsRepositoryPort

import { Inject, Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SUPERADMIN_USERS_SECURITY_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import {
  SuperadminAccountLockSchema,
  SuperadminAccountSessionRevokeSchema,
  SuperadminAccountTempElevationSchema,
  SuperadminAccountUserActionSchema,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-dto/superadmin-users-roles-permissions-role-create-request.dto.js';
import {
  SuperadminUsersSecurityAccountsForbiddenException,
  SuperadminUsersSecurityAccountsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-exceptions/superadmin-users-security-accounts-exceptions.js';
import {
  SuperadminUsersSecurityAccountsGovernanceRepository,
  type LockedAccountEntry,
  type SecurityAccountsRepositoryPort,
  type SecurityActorContext,
  type TempElevationEntry,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-repositories/superadmin-users-security-accounts-governance.repository.js';

export { SuperadminAccountLockSchema, SuperadminAccountTempElevationSchema };

function formatZodIssueFields(issues: readonly { readonly path: readonly PropertyKey[] }[]): string {
  const fields = issues.map((i) => (i.path.length > 0 ? i.path.join('.') : 'payload'));
  return Array.from(new Set(fields)).join(',') || 'payload';
}

@Injectable()
export class SuperadminUsersSecurityAccountsGovernanceService {
  constructor(
    @Inject(SuperadminUsersSecurityAccountsGovernanceRepository)
    private readonly repo: SecurityAccountsRepositoryPort,
  ) {}

  private assertAuth(actor: SecurityActorContext, perm: string) {
    assertSuperadminActor(actor, perm, 'USERS.SECURITY_ACCOUNTS.FORBIDDEN');
  }

  async lockAccount(actor: SecurityActorContext, rawInput: unknown) {
    this.assertAuth(actor, SUPERADMIN_USERS_SECURITY_PERMISSIONS.LOCK);
    const parsed = SuperadminAccountLockSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersSecurityAccountsValidationException(
        `USERS.SECURITY_ACCOUNTS.VALIDATION_FAILED:${formatZodIssueFields(parsed.error.issues)}`,
      );
    }
    if (parsed.data.userId === actor.actorId) {
      throw new SuperadminUsersSecurityAccountsValidationException('USERS.SECURITY_ACCOUNTS.CANNOT_SELF_LOCK');
    }
    const locked = parsed.data.locked ?? true;
    const entry: LockedAccountEntry = {
      userId: parsed.data.userId,
      locked,
      reason: parsed.data.reason?.trim() || (locked ? 'Security precaution by SuperAdmin' : 'Account unlocked by SuperAdmin'),
      lockedAt: new Date().toISOString(),
    };
    return this.repo.saveLockAsync(entry, actor);
  }

  async grantTempElevation(actor: SecurityActorContext, rawInput: unknown) {
    this.assertAuth(actor, SUPERADMIN_USERS_SECURITY_PERMISSIONS.ELEVATE);
    const parsed = SuperadminAccountTempElevationSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersSecurityAccountsValidationException(
        `USERS.SECURITY_ACCOUNTS.VALIDATION_FAILED:${formatZodIssueFields(parsed.error.issues)}`,
      );
    }
    if (parsed.data.userId === actor.actorId) {
      throw new SuperadminUsersSecurityAccountsForbiddenException('USERS.SECURITY_ACCOUNTS.CANNOT_SELF_ELEVATE');
    }
    const expiresAt = new Date(Date.now() + parsed.data.durationHours * 3600_000).toISOString();
    const entry: TempElevationEntry = {
      userId: parsed.data.userId,
      elevatedRole: parsed.data.elevatedRole,
      expiresAt,
      justification: parsed.data.justification,
    };
    return this.repo.saveElevationAsync(entry, actor);
  }

  async triggerPasswordReset(actor: SecurityActorContext, rawInput: unknown) {
    this.assertAuth(actor, SUPERADMIN_USERS_SECURITY_PERMISSIONS.LOCK);
    const parsed = SuperadminAccountUserActionSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersSecurityAccountsValidationException(
        `USERS.SECURITY_ACCOUNTS.VALIDATION_FAILED:${formatZodIssueFields(parsed.error.issues)}`,
      );
    }
    return this.repo.triggerPasswordResetAsync(parsed.data.userId, actor);
  }

  async resetMfa(actor: SecurityActorContext, rawInput: unknown) {
    this.assertAuth(actor, SUPERADMIN_USERS_SECURITY_PERMISSIONS.LOCK);
    const parsed = SuperadminAccountUserActionSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersSecurityAccountsValidationException(
        `USERS.SECURITY_ACCOUNTS.VALIDATION_FAILED:${formatZodIssueFields(parsed.error.issues)}`,
      );
    }
    return this.repo.resetMfaAsync(parsed.data.userId, actor);
  }

  async revokeSession(actor: SecurityActorContext, rawInput: unknown) {
    this.assertAuth(actor, SUPERADMIN_USERS_SECURITY_PERMISSIONS.LOCK);
    const parsed = SuperadminAccountSessionRevokeSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersSecurityAccountsValidationException(
        `USERS.SECURITY_ACCOUNTS.VALIDATION_FAILED:${formatZodIssueFields(parsed.error.issues)}`,
      );
    }
    return this.repo.revokeSessionAsync(parsed.data.userId, parsed.data.sessionId, actor);
  }

  async revokeAllSessions(actor: SecurityActorContext, rawInput: unknown) {
    this.assertAuth(actor, SUPERADMIN_USERS_SECURITY_PERMISSIONS.LOCK);
    const parsed = SuperadminAccountUserActionSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersSecurityAccountsValidationException(
        `USERS.SECURITY_ACCOUNTS.VALIDATION_FAILED:${formatZodIssueFields(parsed.error.issues)}`,
      );
    }
    return this.repo.revokeAllSessionsAsync(parsed.data.userId, actor);
  }
}
