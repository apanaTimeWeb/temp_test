// RESPONSIBILITY: Application service for security-mfa: orchestrates SuperadminSecurityMfaReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityMfaCommandController | SuperadminSecurityMfaQueryController -> SuperadminSecurityMfaService -> SuperadminSecurityMfaReadRepository

import { randomBytes } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSecurityMfaNotFoundException,
  SuperadminSecurityMfaValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-exceptions/superadmin-security-mfa-exceptions.js';
import {
  SuperadminSecurityMfaReadRepository,
  type MfaAuditMeta,
  type MfaEnrollmentRecord,
  type MfaEnrollmentsPaginationMeta,
  type MfaMethodCode,
  type MfaRecoveryCodesRecord,
  type SuperadminSecurityMfaPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-repositories/superadmin-security-mfa-read.repository.js';

export type SuperadminSecurityMfaPolicy = SuperadminSecurityMfaPolicyRecord;
export type { MfaEnrollmentRecord, MfaEnrollmentsPaginationMeta, MfaRecoveryCodesRecord };

export interface MfaActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface MfaRepositoryPort {
  hasLiveDatabase(): boolean;
  getPolicyAsync(): Promise<Partial<SuperadminSecurityMfaPolicyRecord> | null>;
  savePolicyAsync(
    policy: SuperadminSecurityMfaPolicyRecord,
    auditMeta?: MfaAuditMeta,
  ): Promise<SuperadminSecurityMfaPolicyRecord>;
  getRecoveryCodesAsync(): Promise<MfaRecoveryCodesRecord | null>;
  saveRecoveryCodesAsync(
    record: MfaRecoveryCodesRecord,
    auditMeta: MfaAuditMeta,
  ): Promise<MfaRecoveryCodesRecord>;
  findEnrollmentsAsync(query: {
    page: number;
    limit: number;
    role: 'All' | 'SuperAdmin' | 'Admin';
    search?: string;
  }): Promise<{ items: MfaEnrollmentRecord[]; meta: MfaEnrollmentsPaginationMeta }>;
  recordTestAuthAsync(
    id: string,
    auditMeta: MfaAuditMeta,
  ): Promise<{ challenged: true; id: string; lastVerified: string; email: string }>;
}

const DEFAULT_MFA_VALUES: Omit<SuperadminSecurityMfaPolicyRecord, 'updatedAt'> = {
  enabled: true,
  enforcedForSuperadmin: true,
  enforcedForLibraryAdmin: false,
  stepUpAuth: true,
  allowedMethods: ['TOTP', 'EMAIL_OTP'],
  graceLogins: 2,
};

export const SuperadminSecurityMfaPolicySchema = z
  .object({
    enabled: z.boolean().optional(),
    enforcedForSuperadmin: z.boolean(),
    enforcedForLibraryAdmin: z.boolean(),
    stepUpAuth: z.boolean().default(true),
    allowedMethods: z.array(z.enum(['TOTP', 'SMS_OTP', 'EMAIL_OTP', 'WEBAUTHN'])).min(1),
    graceLogins: z.coerce.number().int().min(0).max(5),
  })
  .strict();

const EnrollmentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  role: z.enum(['All', 'SuperAdmin', 'Admin']).default('All'),
  search: z.string().trim().max(100).optional(),
});

function normalizePolicyRecord(
  raw: Partial<SuperadminSecurityMfaPolicyRecord>,
): SuperadminSecurityMfaPolicyRecord {
  const enforcedForSuperadmin =
    typeof raw.enforcedForSuperadmin === 'boolean'
      ? raw.enforcedForSuperadmin
      : DEFAULT_MFA_VALUES.enforcedForSuperadmin;
  const methods: MfaMethodCode[] =
    Array.isArray(raw.allowedMethods) && raw.allowedMethods.length > 0
      ? (raw.allowedMethods as MfaMethodCode[])
      : [...DEFAULT_MFA_VALUES.allowedMethods];
  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : enforcedForSuperadmin,
    enforcedForSuperadmin,
    enforcedForLibraryAdmin:
      typeof raw.enforcedForLibraryAdmin === 'boolean'
        ? raw.enforcedForLibraryAdmin
        : DEFAULT_MFA_VALUES.enforcedForLibraryAdmin,
    stepUpAuth: typeof raw.stepUpAuth === 'boolean' ? raw.stepUpAuth : DEFAULT_MFA_VALUES.stepUpAuth,
    allowedMethods: methods,
    graceLogins:
      typeof raw.graceLogins === 'number' ? raw.graceLogins : DEFAULT_MFA_VALUES.graceLogins,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : new Date().toISOString(),
  };
}

function generateCryptoRecoveryCodes(count = 10): string[] {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = () => {
    const bytes = randomBytes(4);
    return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  };
  return Array.from({ length: count }, () => `${seg()}-${seg()}-${seg()}`);
}

@Injectable()
export class SuperadminSecurityMfaService {
  constructor(
    @Optional()
    private readonly repo: MfaRepositoryPort = new SuperadminSecurityMfaReadRepository(),
  ) {}

  private toAuditMeta(actor: MfaActorContext): MfaAuditMeta {
    return {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId ?? '',
      ipAddress: actor.ipAddress ?? '',
    };
  }

  /**
   * @description Retrieves the persisted MFA policy.
   */
  async getPolicy(actor: MfaActorContext): Promise<SuperadminSecurityMfaPolicy> {
    assertSuperadminActor(actor, 'superadmin.security.mfa.view', 'SECURITY.MFA.FORBIDDEN');
    const policy = await this.repo.getPolicyAsync();
    if (!policy) {
      if (this.repo.hasLiveDatabase()) {
        return this.repo.savePolicyAsync(
          {
            ...DEFAULT_MFA_VALUES,
            updatedAt: new Date().toISOString(),
          },
          this.toAuditMeta(actor),
        );
      }
      throw new SuperadminSecurityMfaNotFoundException(
        'SECURITY.MFA.NOT_FOUND',
        'No MFA policy has been configured yet.',
      );
    }
    return normalizePolicyRecord(policy);
  }

  /**
   * @description Validates and persists the MFA policy.
   */
  async updatePolicy(actor: MfaActorContext, rawInput: unknown): Promise<SuperadminSecurityMfaPolicy> {
    assertSuperadminActor(actor, 'superadmin.security.mfa.update', 'SECURITY.MFA.FORBIDDEN');
    const parsed = SuperadminSecurityMfaPolicySchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSecurityMfaValidationException(
        'SECURITY.MFA.VALIDATION_FAILED',
        parsed.error.message,
      );
    }
    const nextPolicy: SuperadminSecurityMfaPolicy = {
      enabled: parsed.data.enabled ?? parsed.data.enforcedForSuperadmin,
      enforcedForSuperadmin: parsed.data.enforcedForSuperadmin,
      enforcedForLibraryAdmin: parsed.data.enforcedForLibraryAdmin,
      stepUpAuth: parsed.data.stepUpAuth,
      allowedMethods: parsed.data.allowedMethods,
      graceLogins: parsed.data.graceLogins,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.savePolicyAsync(nextPolicy, this.toAuditMeta(actor));
  }

  /**
   * @description Retrieves persisted emergency recovery codes metadata/tokens.
   */
  async getRecoveryCodes(actor: MfaActorContext): Promise<MfaRecoveryCodesRecord> {
    assertSuperadminActor(actor, 'superadmin.security.mfa.view', 'SECURITY.MFA.FORBIDDEN');
    const existing = await this.repo.getRecoveryCodesAsync();
    return existing ?? { codes: [], generatedAt: '' };
  }

  /**
   * @description Generates and persists 10 fresh cryptographically random recovery codes in PostgreSQL.
   */
  async regenerateRecoveryCodes(actor: MfaActorContext): Promise<MfaRecoveryCodesRecord> {
    assertSuperadminActor(actor, 'superadmin.security.mfa.update', 'SECURITY.MFA.FORBIDDEN');
    const record: MfaRecoveryCodesRecord = {
      codes: generateCryptoRecoveryCodes(10),
      generatedAt: new Date().toISOString(),
    };
    return this.repo.saveRecoveryCodesAsync(record, this.toAuditMeta(actor));
  }

  /**
   * @description Lists paginated administrator MFA enrollment records from PostgreSQL.
   */
  async listEnrollments(actor: MfaActorContext, rawQuery: Record<string, unknown> = {}) {
    assertSuperadminActor(actor, 'superadmin.security.mfa.view', 'SECURITY.MFA.FORBIDDEN');
    const parsed = EnrollmentsQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new SuperadminSecurityMfaValidationException(
        'SECURITY.MFA.INVALID_QUERY',
        'Invalid MFA enrollments query parameters.',
      );
    }
    const result = await this.repo.findEnrollmentsAsync(parsed.data);
    return {
      total: result.meta.total,
      items: result.items,
      meta: result.meta,
    };
  }

  /**
   * @description Records an MFA verification challenge dispatch for an enrolled administrator.
   */
  async dispatchTestAuth(actor: MfaActorContext, id: string) {
    assertSuperadminActor(actor, 'superadmin.security.mfa.update', 'SECURITY.MFA.FORBIDDEN');
    const cleanId = typeof id === 'string' ? id.trim() : '';
    if (!cleanId || cleanId.length > 128) {
      throw new SuperadminSecurityMfaValidationException(
        'SECURITY.MFA.INVALID_ENROLLMENT_ID',
        'Enrollment id must be a non-empty string up to 128 characters.',
      );
    }
    return this.repo.recordTestAuthAsync(cleanId, this.toAuditMeta(actor));
  }
}
