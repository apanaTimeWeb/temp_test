// RESPONSIBILITY: Application service for security-mfa: orchestrates SuperadminSecurityMfaReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityMfaCommandController | SuperadminSecurityMfaQueryController -> SuperadminSecurityMfaService -> SuperadminSecurityMfaReadRepository

import { createHash, randomBytes } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SUPERADMIN_SECURITY_MFA_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-constants/superadmin-security-mfa-constants.js';
import {
  EnrollmentsQuerySchema,
  SuperadminSecurityMfaPolicySchema,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-dto/superadmin-security-mfa.dto.js';
import {
  SuperadminSecurityMfaNotFoundException,
  SuperadminSecurityMfaValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-exceptions/superadmin-security-mfa-exceptions.js';
import { SuperadminSecurityMfaReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-repositories/superadmin-security-mfa-read.repository.js';
import type {
  MfaActorContext,
  MfaAuditMeta,
  MfaEnrollmentRecord,
  MfaEnrollmentsListResult,
  MfaEnrollmentsPaginationMeta,
  MfaMethodCode,
  MfaRecoveryCodesRecord,
  MfaRepositoryPort,
  MfaTestAuthResult,
  SuperadminSecurityMfaPolicy,
  SuperadminSecurityMfaPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-types/superadmin-security-mfa-types.js';

export type {
  MfaActorContext,
  MfaEnrollmentRecord,
  MfaEnrollmentsListResult,
  MfaEnrollmentsPaginationMeta,
  MfaRecoveryCodesRecord,
  MfaRepositoryPort,
  MfaTestAuthResult,
  SuperadminSecurityMfaPolicy,
};
export { SuperadminSecurityMfaPolicySchema };

const { DEFAULT_VALUES, PERMISSIONS, VALIDATION } = SUPERADMIN_SECURITY_MFA_CONSTANTS;

function normalizePolicyRecord(
  raw: Partial<SuperadminSecurityMfaPolicyRecord>,
): SuperadminSecurityMfaPolicyRecord {
  const enforcedForSuperadmin =
    typeof raw.enforcedForSuperadmin === 'boolean'
      ? raw.enforcedForSuperadmin
      : DEFAULT_VALUES.enforcedForSuperadmin;
  const methods: readonly MfaMethodCode[] =
    Array.isArray(raw.allowedMethods) && raw.allowedMethods.length > 0
      ? raw.allowedMethods
      : [...DEFAULT_VALUES.allowedMethods];
  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : enforcedForSuperadmin,
    enforcedForSuperadmin,
    enforcedForLibraryAdmin:
      typeof raw.enforcedForLibraryAdmin === 'boolean'
        ? raw.enforcedForLibraryAdmin
        : DEFAULT_VALUES.enforcedForLibraryAdmin,
    stepUpAuth: typeof raw.stepUpAuth === 'boolean' ? raw.stepUpAuth : DEFAULT_VALUES.stepUpAuth,
    allowedMethods: methods,
    graceLogins: typeof raw.graceLogins === 'number' ? raw.graceLogins : DEFAULT_VALUES.graceLogins,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : new Date().toISOString(),
  };
}

function generateCryptoRecoveryCodes(count: number = VALIDATION.RECOVERY_CODE_COUNT): string[] {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = (): string => {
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
   * @description Retrieves the persisted MFA policy (strict read; never auto-writes on GET).
   */
  async getPolicy(actor: MfaActorContext): Promise<SuperadminSecurityMfaPolicy> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, 'SECURITY.MFA.FORBIDDEN');
    const policy = await this.repo.getPolicyAsync();
    if (!policy) {
      throw new SuperadminSecurityMfaNotFoundException(
        'SECURITY.MFA.NOT_FOUND',
        'No MFA policy has been configured yet.',
        'errors.not_found',
      );
    }
    return normalizePolicyRecord(policy);
  }

  /**
   * @description Validates and persists the MFA policy.
   */
  async updatePolicy(actor: MfaActorContext, rawInput: unknown): Promise<SuperadminSecurityMfaPolicy> {
    assertSuperadminActor(actor, PERMISSIONS.UPDATE, 'SECURITY.MFA.FORBIDDEN');
    const parsed = SuperadminSecurityMfaPolicySchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSecurityMfaValidationException(
        'SECURITY.MFA.VALIDATION_FAILED',
        parsed.error.issues[0]?.message ?? 'Invalid MFA policy payload.',
        'errors.validation_failed',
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
   * @description Retrieves masked metadata for emergency recovery codes (never returns plaintext secrets on GET).
   */
  async getRecoveryCodes(actor: MfaActorContext): Promise<MfaRecoveryCodesRecord> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, 'SECURITY.MFA.FORBIDDEN');
    const existing = await this.repo.getRecoveryCodesAsync();
    if (!existing) return { codes: [], generatedAt: '' };
    return {
      codes: existing.codes.map((entry) => (entry.startsWith('sha256:') ? '••••-••••-••••' : '••••-••••-••••')),
      generatedAt: existing.generatedAt,
    };
  }

  /**
   * @description Generates 10 fresh recovery codes, persists ONLY SHA-256 hashes, and reveals plaintext once.
   */
  async regenerateRecoveryCodes(actor: MfaActorContext): Promise<MfaRecoveryCodesRecord> {
    assertSuperadminActor(actor, PERMISSIONS.UPDATE, 'SECURITY.MFA.FORBIDDEN');
    const plaintextCodes = generateCryptoRecoveryCodes(VALIDATION.RECOVERY_CODE_COUNT);
    const generatedAt = new Date().toISOString();
    const hashedRecord: MfaRecoveryCodesRecord = {
      codes: plaintextCodes.map((code) => `sha256:${createHash('sha256').update(code).digest('hex')}`),
      generatedAt,
    };
    await this.repo.saveRecoveryCodesAsync(hashedRecord, this.toAuditMeta(actor));
    return { codes: plaintextCodes, generatedAt };
  }

  /**
   * @description Lists paginated administrator MFA enrollment records from PostgreSQL.
   */
  async listEnrollments(
    actor: MfaActorContext,
    rawQuery: Record<string, unknown> = {},
  ): Promise<MfaEnrollmentsListResult> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, 'SECURITY.MFA.FORBIDDEN');
    const parsed = EnrollmentsQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new SuperadminSecurityMfaValidationException(
        'SECURITY.MFA.INVALID_QUERY',
        parsed.error.issues[0]?.message ?? 'Invalid MFA enrollments query parameters.',
        'errors.invalid_query',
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
  async dispatchTestAuth(actor: MfaActorContext, id: string): Promise<MfaTestAuthResult> {
    assertSuperadminActor(actor, PERMISSIONS.UPDATE, 'SECURITY.MFA.FORBIDDEN');
    const cleanId = typeof id === 'string' ? id.trim() : '';
    if (!cleanId || cleanId.length > VALIDATION.MAX_ENROLLMENT_ID_LENGTH) {
      throw new SuperadminSecurityMfaValidationException(
        'SECURITY.MFA.INVALID_ENROLLMENT_ID',
        `Enrollment id must be a non-empty string up to ${VALIDATION.MAX_ENROLLMENT_ID_LENGTH} characters.`,
        'errors.invalid_enrollment_id',
      );
    }
    return this.repo.recordTestAuthAsync(cleanId, this.toAuditMeta(actor));
  }
}
