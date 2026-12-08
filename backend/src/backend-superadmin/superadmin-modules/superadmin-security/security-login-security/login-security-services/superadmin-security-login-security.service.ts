// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { z } from 'zod';

export const SuperadminSecurityLoginPolicySchema = z
  .object({
    maxFailed: z.coerce.number().int().min(1).max(20),
    lockDuration: z.coerce.number().int().min(1).max(1440),
    sessionTimeout: z.coerce.number().int().min(1).max(10080),
    forceLogout: z.boolean(),
  })
  .strict();

export type SuperadminSecurityLoginPolicy = z.infer<typeof SuperadminSecurityLoginPolicySchema> & {
  readonly updatedAt: string;
};

/**
 * superadmin-security-login-security.service implementation.
 */
@Injectable()
export class SuperadminSecurityLoginSecurityService {
  private policy: SuperadminSecurityLoginPolicy = {
    maxFailed: 5,
    lockDuration: 30,
    sessionTimeout: 480,
    forceLogout: true,
    updatedAt: '2026-06-01T00:00:00.000Z',
  };

  getPolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.security.login.view')) {
      throw new ForbiddenException('SECURITY.LOGIN.FORBIDDEN');
    }
    return this.policy;
  }

  updatePolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.security.login.update')) {
      throw new ForbiddenException('SECURITY.LOGIN.FORBIDDEN');
    }
    const parsed = SuperadminSecurityLoginPolicySchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    this.policy = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.policy;
  }
}
