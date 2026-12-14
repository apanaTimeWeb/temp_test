// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin MFA policy.
// FLOW: SuperadminSecurityMfaService -> SuperadminSecurityMfaReadRepository -> PostgreSQL (superadmin_security_mfa_policy_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminSecurityMfaInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-exceptions/superadmin-security-mfa-exceptions.js';

export interface SuperadminSecurityMfaPolicyRecord {
  readonly enforcedForSuperadmin: boolean;
  readonly enforcedForLibraryAdmin: boolean;
  readonly allowedMethods: readonly ('TOTP' | 'SMS_OTP' | 'EMAIL_OTP' | 'WEBAUTHN')[];
  readonly graceLogins: number;
  readonly updatedAt: string;
}

const DEFAULT_POLICY_KEY = 'default';

@Injectable()
export class SuperadminSecurityMfaReadRepository {
  private seededPolicy: SuperadminSecurityMfaPolicyRecord | null = null;
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSecurityMfaInternalException(
      'SECURITY.MFA.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for MFA policy.',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource);
  }

  /**
   * @description Seeds MFA policy strictly for offline unit test harnesses.
   */
  seed(policy: SuperadminSecurityMfaPolicyRecord | null): void {
    this.seededPolicy = policy;
    this.seeded = true;
  }

  /**
   * @description Reads the persisted MFA policy from PostgreSQL.
   */
  async getPolicyAsync(): Promise<SuperadminSecurityMfaPolicyRecord | null> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_security_mfa_policy_records
           WHERE policy_key = $1 AND deleted_at IS NULL LIMIT 1`,
          [DEFAULT_POLICY_KEY],
        )) as Array<{ payload: SuperadminSecurityMfaPolicyRecord }>;
        return rows[0]?.payload ?? null;
      } catch (err) {
        if (err instanceof SuperadminSecurityMfaInternalException) throw err;
        throw new SuperadminSecurityMfaInternalException(
          'SECURITY.MFA.QUERY_FAILED',
          'Failed to query MFA policy from PostgreSQL.',
        );
      }
    }
    return this.seededPolicy;
  }

  /**
   * @description Upserts the MFA policy in PostgreSQL.
   */
  async savePolicyAsync(
    policy: SuperadminSecurityMfaPolicyRecord,
  ): Promise<SuperadminSecurityMfaPolicyRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_security_mfa_policy_records (policy_key, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (policy_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
          [DEFAULT_POLICY_KEY, JSON.stringify(policy)],
        );
        return policy;
      } catch (err) {
        if (err instanceof SuperadminSecurityMfaInternalException) throw err;
        throw new SuperadminSecurityMfaInternalException(
          'SECURITY.MFA.PERSIST_FAILED',
          'Failed to persist MFA policy in PostgreSQL.',
        );
      }
    }
    this.seededPolicy = policy;
    return policy;
  }
}
