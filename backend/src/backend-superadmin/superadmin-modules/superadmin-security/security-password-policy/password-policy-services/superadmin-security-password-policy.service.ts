// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { z } from 'zod';

export const SuperadminSecurityPasswordPolicySchema = z
  .object({
    upper: z.boolean(),
    symbol: z.boolean(),
    length: z.coerce.number().int().min(8).max(128),
    expiry: z.coerce.number().int().min(1).max(365),
  })
  .strict();

export type SuperadminSecurityPasswordPolicy = z.infer<typeof SuperadminSecurityPasswordPolicySchema> & {
  readonly updatedAt: string;
};

/**
 * superadmin-security-password-policy.service implementation.
 */
@Injectable()
export class SuperadminSecurityPasswordPolicyService {
  private policy: SuperadminSecurityPasswordPolicy = {
    upper: true,
    symbol: true,
    length: 12,
    expiry: 90,
    updatedAt: '2026-06-01T00:00:00.000Z',
  };

  getPolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.security.password_policy.view')) {
      throw new ForbiddenException('SECURITY.PASSWORD_POLICY.FORBIDDEN');
    }
    return this.policy;
  }

  updatePolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.security.password_policy.update')) {
      throw new ForbiddenException('SECURITY.PASSWORD_POLICY.FORBIDDEN');
    }
    const parsed = SuperadminSecurityPasswordPolicySchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    this.policy = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.policy;
  }
}
