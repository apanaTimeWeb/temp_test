// RESPONSIBILITY: Application service for security-mfa: orchestrates SuperadminSecurityMfaReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityMfaCommandController | SuperadminSecurityMfaQueryController -> SuperadminSecurityMfaService -> SuperadminSecurityMfaReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSecurityMfaNotFoundException,
  SuperadminSecurityMfaValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-exceptions/superadmin-security-mfa-exceptions.js';
import {
  SuperadminSecurityMfaReadRepository,
  type SuperadminSecurityMfaPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-repositories/superadmin-security-mfa-read.repository.js';

export const SuperadminSecurityMfaPolicySchema = z
  .object({
    enforcedForSuperadmin: z.boolean(),
    enforcedForLibraryAdmin: z.boolean(),
    allowedMethods: z.array(z.enum(['TOTP', 'SMS_OTP', 'EMAIL_OTP', 'WEBAUTHN'])).min(1),
    graceLogins: z.coerce.number().int().min(0).max(5),
  })
  .strict();

export type SuperadminSecurityMfaPolicy = SuperadminSecurityMfaPolicyRecord;

/**
 * superadmin-security-mfa.service implementation.
 */
@Injectable()
export class SuperadminSecurityMfaService {
  private readonly repo: SuperadminSecurityMfaReadRepository;

  constructor(@Optional() repository?: SuperadminSecurityMfaReadRepository) {
    this.repo = repository ?? new SuperadminSecurityMfaReadRepository();
  }

  /**
   * @description Seeds MFA policy strictly for offline unit test harnesses.
   */
  seed(policy: SuperadminSecurityMfaPolicy | null): void {
    this.repo.seed(policy);
  }

  /**
   * @description Retrieves the persisted MFA policy.
   */
  async getPolicy(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.security.mfa.view', 'SECURITY.MFA.FORBIDDEN');
    const policy = await this.repo.getPolicyAsync();
    if (!policy) {
      if (this.repo.hasLiveDatabase()) {
        return this.repo.savePolicyAsync({
          enforcedForSuperadmin: true,
          enforcedForLibraryAdmin: false,
          allowedMethods: ['TOTP', 'EMAIL_OTP'],
          graceLogins: 2,
          updatedAt: new Date().toISOString(),
        });
      }
      throw new SuperadminSecurityMfaNotFoundException(
        'SECURITY.MFA.NOT_FOUND',
        'No MFA policy has been configured yet.',
      );
    }
    return policy;
  }

  /**
   * @description Validates and persists the MFA policy.
   */
  async updatePolicy(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawInput: unknown,
  ) {
    assertSuperadminActor(actor, 'superadmin.security.mfa.update', 'SECURITY.MFA.FORBIDDEN');
    const parsed = SuperadminSecurityMfaPolicySchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSecurityMfaValidationException(
        'SECURITY.MFA.VALIDATION_FAILED',
        parsed.error.message,
      );
    }
    const nextPolicy: SuperadminSecurityMfaPolicy = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.savePolicyAsync(nextPolicy);
  }
}
