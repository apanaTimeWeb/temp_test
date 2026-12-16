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
  type PasswordPolicyAuditMeta,
  type SuperadminSecurityPasswordPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-repositories/superadmin-security-password-policy-read.repository.js';

export type SuperadminSecurityPasswordPolicy = SuperadminSecurityPasswordPolicyRecord;

export interface PasswordPolicyActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface PasswordPolicyRepositoryPort {
  hasLiveDatabase(): boolean;
  getPolicyAsync(): Promise<Partial<SuperadminSecurityPasswordPolicyRecord> | null>;
  savePolicyAsync(
    policy: SuperadminSecurityPasswordPolicyRecord,
    auditMeta?: PasswordPolicyAuditMeta,
  ): Promise<SuperadminSecurityPasswordPolicyRecord>;
}

const DEFAULT_PASSWORD_POLICY: Omit<SuperadminSecurityPasswordPolicyRecord, 'updatedAt'> = {
  upper: true,
  symbol: true,
  length: 12,
  expiry: 90,
  requireNumbers: true,
  requireLowercase: true,
  preventHistoryCount: 5,
  hashingAlgorithm: 'Argon2id',
};

export const SuperadminSecurityPasswordPolicySchema = z
  .object({
    upper: z.boolean(),
    symbol: z.boolean(),
    length: z.coerce.number().int().min(8).max(128),
    expiry: z.coerce.number().int().min(1).max(365),
    requireNumbers: z.boolean().default(true),
    requireLowercase: z.boolean().default(true),
    preventHistoryCount: z.coerce.number().int().min(1).max(24).default(5),
    hashingAlgorithm: z.enum(['Argon2id', 'bcrypt']).default('Argon2id'),
  })
  .strict();

function normalizeStoredPolicy(
  raw: Partial<SuperadminSecurityPasswordPolicyRecord>,
): SuperadminSecurityPasswordPolicyRecord {
  const algo = raw.hashingAlgorithm === 'bcrypt' ? 'bcrypt' : 'Argon2id';
  return {
    upper: typeof raw.upper === 'boolean' ? raw.upper : DEFAULT_PASSWORD_POLICY.upper,
    symbol: typeof raw.symbol === 'boolean' ? raw.symbol : DEFAULT_PASSWORD_POLICY.symbol,
    length: typeof raw.length === 'number' ? raw.length : DEFAULT_PASSWORD_POLICY.length,
    expiry: typeof raw.expiry === 'number' ? raw.expiry : DEFAULT_PASSWORD_POLICY.expiry,
    requireNumbers:
      typeof raw.requireNumbers === 'boolean'
        ? raw.requireNumbers
        : DEFAULT_PASSWORD_POLICY.requireNumbers,
    requireLowercase:
      typeof raw.requireLowercase === 'boolean'
        ? raw.requireLowercase
        : DEFAULT_PASSWORD_POLICY.requireLowercase,
    preventHistoryCount:
      typeof raw.preventHistoryCount === 'number'
        ? raw.preventHistoryCount
        : DEFAULT_PASSWORD_POLICY.preventHistoryCount,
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
   * @description Retrieves the persisted password policy.
   */
  async getPolicy(actor: PasswordPolicyActorContext): Promise<SuperadminSecurityPasswordPolicy> {
    assertSuperadminActor(
      actor,
      'superadmin.security.password_policy.view',
      'SECURITY.PASSWORD_POLICY.FORBIDDEN',
    );
    const policy = await this.repo.getPolicyAsync();
    if (!policy) {
      if (this.repo.hasLiveDatabase()) {
        return this.repo.savePolicyAsync(
          {
            ...DEFAULT_PASSWORD_POLICY,
            updatedAt: new Date().toISOString(),
          },
          this.toAuditMeta(actor),
        );
      }
      throw new SuperadminSecurityPasswordPolicyNotFoundException(
        'SECURITY.PASSWORD_POLICY.NOT_FOUND',
        'No password policy has been configured yet.',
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
    assertSuperadminActor(
      actor,
      'superadmin.security.password_policy.update',
      'SECURITY.PASSWORD_POLICY.FORBIDDEN',
    );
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
    return this.repo.savePolicyAsync(nextPolicy, this.toAuditMeta(actor));
  }
}
