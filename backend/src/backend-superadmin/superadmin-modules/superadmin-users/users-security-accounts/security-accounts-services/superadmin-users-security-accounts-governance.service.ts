// RESPONSIBILITY: Application service for users-security-accounts (governance): orchestrates SuperadminUsersSecurityAccountsGovernanceRepository; owns no SQL (Rule 7).
// FLOW: SuperadminUsersSecurityAccountsController -> SuperadminUsersSecurityAccountsGovernanceService -> SuperadminUsersSecurityAccountsGovernanceRepository

import { BadRequestException, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminUsersSecurityAccountsGovernanceRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/security-accounts-repositories/superadmin-users-security-accounts-governance.repository.js';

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

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'USERS.SECURITY_ACCOUNTS.FORBIDDEN');
  }

  /**
   * @description Executes lockAccount operation.
   * @returns Promise resolving to the operation result.
   */
  async lockAccount(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.users.security_accounts.lock');
    const parsed = SuperadminAccountLockSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const entry = {
      userId: parsed.data.userId,
      reason: parsed.data.reason,
      lockedAt: new Date().toISOString(),
    };
    return this.repo.saveLockAsync(entry);
  }

  /**
   * @description Executes grantTempElevation operation.
   * @returns Promise resolving to the operation result.
   */
  async grantTempElevation(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.users.security_accounts.elevate');
    const parsed = SuperadminAccountTempElevationSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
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
