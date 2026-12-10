// RESPONSIBILITY: Application service for security-password-policy (security password policy): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityPasswordPolicyCommandController | SuperadminSecurityPasswordPolicyQueryController -> SuperadminSecurityPasswordPolicyService -> domain rules only

import { BadRequestException, Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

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

  /**
   * @description Executes getPolicy operation.
   * @returns Operation result.
   */
  getPolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.security.password_policy.view', 'SECURITY.PASSWORD_POLICY.FORBIDDEN');
    return this.policy;
  }

  /**
   * @description Executes updatePolicy operation.
   * @returns Operation result.
   */
  updatePolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.security.password_policy.update', 'SECURITY.PASSWORD_POLICY.FORBIDDEN');
    const parsed = SuperadminSecurityPasswordPolicySchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    this.policy = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.policy;
  }
}
