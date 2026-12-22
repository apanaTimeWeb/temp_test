// RESPONSIBILITY: Application service for security-password-policy: orchestrates SuperadminSecurityPasswordPolicyReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityPasswordPolicyCommandController | SuperadminSecurityPasswordPolicyQueryController -> SuperadminSecurityPasswordPolicyService -> SuperadminSecurityPasswordPolicyReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SUPERADMIN_SECURITY_PASSWORD_POLICY_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-constants/superadmin-security-password-policy-constants.js';
import { SuperadminSecurityPasswordPolicySchema } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-dto/superadmin-security-password-policy.dto.js';
import {
  SuperadminSecurityPasswordPolicyNotFoundException,
  SuperadminSecurityPasswordPolicyValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-exceptions/superadmin-security-password-policy-exceptions.js';
import { SuperadminSecurityPasswordPolicyReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-repositories/superadmin-security-password-policy-read.repository.js';
import type {
  PasswordPolicyActorContext,
  PasswordPolicyAuditMeta,
  PasswordPolicyRepositoryPort,
  SuperadminSecurityPasswordPolicy,
  SuperadminSecurityPasswordPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-types/superadmin-security-password-policy-types.js';

export type {
  PasswordPolicyActorContext,
  PasswordPolicyRepositoryPort,
  SuperadminSecurityPasswordPolicy,
};
export { SuperadminSecurityPasswordPolicySchema };

const { DEFAULT_VALUES, PERMISSIONS } = SUPERADMIN_SECURITY_PASSWORD_POLICY_CONSTANTS;

function normalizeStoredPolicy(
  raw: Partial<SuperadminSecurityPasswordPolicyRecord>,
): SuperadminSecurityPasswordPolicyRecord {
  const algo = raw.hashingAlgorithm === 'bcrypt' ? 'bcrypt' : 'Argon2id';
  return {
    upper: typeof raw.upper === 'boolean' ? raw.upper : DEFAULT_VALUES.upper,
    symbol: typeof raw.symbol === 'boolean' ? raw.symbol : DEFAULT_VALUES.symbol,
    length: typeof raw.length === 'number' ? raw.length : DEFAULT_VALUES.length,
    expiry: typeof raw.expiry === 'number' ? raw.expiry : DEFAULT_VALUES.expiry,
    requireNumbers:
      typeof raw.requireNumbers === 'boolean'
        ? raw.requireNumbers
        : DEFAULT_VALUES.requireNumbers,
    requireLowercase:
      typeof raw.requireLowercase === 'boolean'
        ? raw.requireLowercase
        : DEFAULT_VALUES.requireLowercase,
    preventHistoryCount:
      typeof raw.preventHistoryCount === 'number'
        ? raw.preventHistoryCount
        : DEFAULT_VALUES.preventHistoryCount,
    hashingAlgorithm: algo,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : new Date().toISOString(),
  };
}

@Injectable()
export class SuperadminSecurityPasswordPolicyService {
  constructor(
    @Optional()
    private readonly repo: PasswordPolicyRepositoryPort = new SuperadminSecurityPasswordPolicyReadRepository(),
  ) {}

  private toAuditMeta(actor: PasswordPolicyActorContext): PasswordPolicyAuditMeta {
    return {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId ?? '',
      ipAddress: actor.ipAddress ?? '',
    };
  }

  /**
   * @description Retrieves the persisted password policy (strict read; never auto-writes on GET).
   */
  async getPolicy(actor: PasswordPolicyActorContext): Promise<SuperadminSecurityPasswordPolicy> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, 'SECURITY.PASSWORD_POLICY.FORBIDDEN');
    const policy = await this.repo.getPolicyAsync();
    if (!policy) {
      throw new SuperadminSecurityPasswordPolicyNotFoundException(
        'SECURITY.PASSWORD_POLICY.NOT_FOUND',
        'No password policy has been configured yet.',
        'errors.not_found',
      );
    }
    return normalizeStoredPolicy(policy);
  }

  /**
   * @description Validates and persists the password policy.
   */
  async updatePolicy(
    actor: PasswordPolicyActorContext,
    rawInput: unknown,
  ): Promise<SuperadminSecurityPasswordPolicy> {
    assertSuperadminActor(actor, PERMISSIONS.UPDATE, 'SECURITY.PASSWORD_POLICY.FORBIDDEN');
    const parsed = SuperadminSecurityPasswordPolicySchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSecurityPasswordPolicyValidationException(
        'SECURITY.PASSWORD_POLICY.VALIDATION_FAILED',
        parsed.error.issues[0]?.message ?? 'Invalid password policy payload.',
        'errors.validation_failed',
      );
    }
    const nextPolicy: SuperadminSecurityPasswordPolicy = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.savePolicyAsync(nextPolicy, this.toAuditMeta(actor));
  }
}
