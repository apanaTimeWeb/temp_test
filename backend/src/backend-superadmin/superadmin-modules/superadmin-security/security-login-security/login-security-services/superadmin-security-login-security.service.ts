// RESPONSIBILITY: Application service for security-login-security: orchestrates SuperadminSecurityLoginSecurityReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityLoginSecurityCommandController | SuperadminSecurityLoginSecurityQueryController -> SuperadminSecurityLoginSecurityService -> SuperadminSecurityLoginSecurityReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSecurityLoginSecurityNotFoundException,
  SuperadminSecurityLoginSecurityValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-exceptions/superadmin-security-login-security-exceptions.js';
import {
  SuperadminSecurityLoginSecurityReadRepository,
  type SuperadminSecurityLoginPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-repositories/superadmin-security-login-security-read.repository.js';

export const SuperadminSecurityLoginPolicySchema = z
  .object({
    maxFailed: z.coerce.number().int().min(1).max(20),
    lockDuration: z.coerce.number().int().min(1).max(1440),
    sessionTimeout: z.coerce.number().int().min(1).max(10080),
    forceLogout: z.boolean(),
  })
  .strict();

export type SuperadminSecurityLoginPolicy = SuperadminSecurityLoginPolicyRecord;

/**
 * superadmin-security-login-security.service implementation.
 */
@Injectable()
export class SuperadminSecurityLoginSecurityService {
  private readonly repo: SuperadminSecurityLoginSecurityReadRepository;

  constructor(@Optional() repository?: SuperadminSecurityLoginSecurityReadRepository) {
    this.repo = repository ?? new SuperadminSecurityLoginSecurityReadRepository();
  }

  /**
   * @description Seeds login policy strictly for offline unit test harnesses.
   */
  seed(policy: SuperadminSecurityLoginPolicy | null): void {
    this.repo.seed(policy);
  }

  /**
   * @description Retrieves the persisted login security policy.
   */
  async getPolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.security.login.view', 'SECURITY.LOGIN.FORBIDDEN');
    const policy = await this.repo.getPolicyAsync();
    if (!policy) {
      if (this.repo.hasLiveDatabase()) {
        return this.repo.savePolicyAsync({
          maxFailed: 5,
          lockDuration: 15,
          sessionTimeout: 60,
          forceLogout: false,
          updatedAt: new Date().toISOString(),
        });
      }
      throw new SuperadminSecurityLoginSecurityNotFoundException(
        'SECURITY.LOGIN.NOT_FOUND',
        'No login security policy has been configured yet.',
      );
    }
    return policy;
  }

  /**
   * @description Validates and persists the login security policy.
   */
  async updatePolicy(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawInput: unknown,
  ) {
    assertSuperadminActor(actor, 'superadmin.security.login.update', 'SECURITY.LOGIN.FORBIDDEN');
    const parsed = SuperadminSecurityLoginPolicySchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSecurityLoginSecurityValidationException(
        'SECURITY.LOGIN.VALIDATION_FAILED',
        parsed.error.message,
      );
    }
    const nextPolicy: SuperadminSecurityLoginPolicy = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.savePolicyAsync(nextPolicy);
  }
}
