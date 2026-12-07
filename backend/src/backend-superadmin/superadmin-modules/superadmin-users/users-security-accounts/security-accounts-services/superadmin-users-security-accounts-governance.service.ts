import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { z } from 'zod';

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

@Injectable()
export class SuperadminUsersSecurityAccountsGovernanceService {
  private readonly lockedAccounts = new Map<string, { userId: string; reason: string; lockedAt: string }>();
  private readonly elevations = new Map<
    string,
    { userId: string; elevatedRole: string; expiresAt: string; justification: string }
  >();

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes(perm)) {
      throw new ForbiddenException('USERS.SECURITY_ACCOUNTS.FORBIDDEN');
    }
  }

  lockAccount(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.users.security_accounts.lock');
    const parsed = SuperadminAccountLockSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const entry = {
      userId: parsed.data.userId,
      reason: parsed.data.reason,
      lockedAt: new Date().toISOString(),
    };
    this.lockedAccounts.set(parsed.data.userId, entry);
    return entry;
  }

  grantTempElevation(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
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
    this.elevations.set(parsed.data.userId, entry);
    return entry;
  }
}
