// RESPONSIBILITY: Application service for security-login-security (security login security): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityLoginSecurityCommandController | SuperadminSecurityLoginSecurityQueryController -> SuperadminSecurityLoginSecurityService -> domain rules only

import { BadRequestException, Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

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

  /**
   * @description Executes getPolicy operation.
   * @returns Operation result.
   */
  getPolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.security.login.view', 'SECURITY.LOGIN.FORBIDDEN');
    return this.policy;
  }

  /**
   * @description Executes updatePolicy operation.
   * @returns Operation result.
   */
  updatePolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.security.login.update', 'SECURITY.LOGIN.FORBIDDEN');
    const parsed = SuperadminSecurityLoginPolicySchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    this.policy = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.policy;
  }
}
