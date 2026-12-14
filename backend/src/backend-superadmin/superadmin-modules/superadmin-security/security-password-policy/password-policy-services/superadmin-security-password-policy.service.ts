// RESPONSIBILITY: Application service for security-password-policy: orchestrates SuperadminSecurityPasswordPolicyReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityPasswordPolicyCommandController | SuperadminSecurityPasswordPolicyQueryController -> SuperadminSecurityPasswordPolicyService -> SuperadminSecurityPasswordPolicyReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSecurityPasswordPolicyNotFoundException,
  SuperadminSecurityPasswordPolicyValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-exceptions/superadmin-security-password-policy-exceptions.js';
import {
  SuperadminSecurityPasswordPolicyReadRepository,
  type SuperadminSecurityPasswordPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-repositories/superadmin-security-password-policy-read.repository.js';

export const SuperadminSecurityPasswordPolicySchema = z
  .object({
    upper: z.boolean(),
    symbol: z.boolean(),
    length: z.coerce.number().int().min(8).max(128),
    expiry: z.coerce.number().int().min(1).max(365),
  })
  .strict();

export type SuperadminSecurityPasswordPolicy = SuperadminSecurityPasswordPolicyRecord;

/**
 * superadmin-security-password-policy.service implementation.
 */
@Injectable()
export class SuperadminSecurityPasswordPolicyService {
  private readonly repo: SuperadminSecurityPasswordPolicyReadRepository;

  constructor(@Optional() repository?: SuperadminSecurityPasswordPolicyReadRepository) {
    this.repo = repository ?? new SuperadminSecurityPasswordPolicyReadRepository();
  }

  /**
   * @description Seeds password policy strictly for offline unit test harnesses.
   */
  seed(policy: SuperadminSecurityPasswordPolicy | null): void {
    this.repo.seed(policy);
  }

  /**
   * @description Retrieves the persisted password policy.
   */
  async getPolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.security.password_policy.view', 'SECURITY.PASSWORD_POLICY.FORBIDDEN');
    const policy = await this.repo.getPolicyAsync();
    if (!policy) {
      if (this.repo.hasLiveDatabase()) {
        return this.repo.savePolicyAsync({
          upper: true,
          symbol: true,
          length: 12,
          expiry: 90,
          updatedAt: new Date().toISOString(),
        });
      }
      throw new SuperadminSecurityPasswordPolicyNotFoundException(
        'SECURITY.PASSWORD_POLICY.NOT_FOUND',
        'No password policy has been configured yet.',
      );
    }
    return policy;
  }

  /**
   * @description Validates and persists the password policy.
   */
  async updatePolicy(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawInput: unknown,
  ) {
    assertSuperadminActor(actor, 'superadmin.security.password_policy.update', 'SECURITY.PASSWORD_POLICY.FORBIDDEN');
    const parsed = SuperadminSecurityPasswordPolicySchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSecurityPasswordPolicyValidationException(
        'SECURITY.PASSWORD_POLICY.VALIDATION_FAILED',
        parsed.error.message,
      );
    }
    const nextPolicy: SuperadminSecurityPasswordPolicy = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.savePolicyAsync(nextPolicy);
  }
}
