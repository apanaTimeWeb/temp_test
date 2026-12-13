// RESPONSIBILITY: Application service for users-security-accounts (governance): orchestrates SuperadminUsersSecurityAccountsGovernanceRepository; owns no SQL (Rule 7).
// FLOW: SuperadminUsersSecurityAccountsController -> SuperadminUsersSecurityAccountsGovernanceService -> SuperadminUsersSecurityAccountsGovernanceRepository

import { Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminUsersSecurityAccountsForbiddenException,
  SuperadminUsersSecurityAccountsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/security-accounts-exceptions/superadmin-users-security-accounts-exceptions.js';
import {
  SuperadminUsersSecurityAccountsGovernanceRepository,
  type LockedAccountEntry,
  type TempElevationEntry,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/security-accounts-repositories/superadmin-users-security-accounts-governance.repository.js';

export const SuperadminAccountLockSchema = z
  .object({
    userId: z.string().trim().min(1),
    reason: z.string().trim().min(5).max(500),
  })
  .strict();

export const SuperadminAccountTempElevationSchema = z
  .object({
    userId: z.string().trim().min(1),
    elevatedRole: z.string().trim().min(1),
    durationHours: z.coerce.number().int().min(1).max(168),
    justification: z.string().trim().min(5).max(500),
  })
  .strict();

/**
 * superadmin-users-security-accounts-governance.service implementation.
 */
@Injectable()
export class SuperadminUsersSecurityAccountsGovernanceService {
  private readonly repo: SuperadminUsersSecurityAccountsGovernanceRepository;

  constructor(@Optional() repository?: SuperadminUsersSecurityAccountsGovernanceRepository) {
    this.repo = repository ?? new SuperadminUsersSecurityAccountsGovernanceRepository();
  }

  seed(locks: readonly LockedAccountEntry[] = [], elevations: readonly TempElevationEntry[] = []): void {
    this.repo.seed(locks, elevations);
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'USERS.SECURITY_ACCOUNTS.FORBIDDEN');
  }

  /**
   * @description Locks a target user account with self-lock prevention.
   */
  async lockAccount(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.users.security_accounts.lock');
    const parsed = SuperadminAccountLockSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersSecurityAccountsValidationException(parsed.error.message);
    }
    if (parsed.data.userId === actor.actorId) {
      throw new SuperadminUsersSecurityAccountsValidationException('USERS.SECURITY_ACCOUNTS.CANNOT_SELF_LOCK');
    }
    const entry = {
      userId: parsed.data.userId,
      reason: parsed.data.reason,
      lockedAt: new Date().toISOString(),
    };
    return this.repo.saveLockAsync(entry);
  }

  /**
   * @description Grants temporary privilege elevation to a target user with self-elevation prevention.
   */
  async grantTempElevation(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.users.security_accounts.elevate');
    const parsed = SuperadminAccountTempElevationSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersSecurityAccountsValidationException(parsed.error.message);
    }
    if (parsed.data.userId === actor.actorId) {
      throw new SuperadminUsersSecurityAccountsForbiddenException('USERS.SECURITY_ACCOUNTS.CANNOT_SELF_ELEVATE');
    }
    const expiresAt = new Date(Date.now() + parsed.data.durationHours * 3600_000).toISOString();
    const entry = {
      userId: parsed.data.userId,
      elevatedRole: parsed.data.elevatedRole,
      expiresAt,
      justification: parsed.data.justification,
    };
    return this.repo.saveElevationAsync(entry);
  }
}
