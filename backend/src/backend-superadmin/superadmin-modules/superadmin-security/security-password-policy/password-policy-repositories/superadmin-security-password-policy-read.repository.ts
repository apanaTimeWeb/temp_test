// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin password policy.
// FLOW: SuperadminSecurityPasswordPolicyService -> SuperadminSecurityPasswordPolicyReadRepository -> PostgreSQL (superadmin_security_password_policy_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminSecurityPasswordPolicyInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-exceptions/superadmin-security-password-policy-exceptions.js';

export interface SuperadminSecurityPasswordPolicyRecord {
  readonly upper: boolean;
  readonly symbol: boolean;
  readonly length: number;
  readonly expiry: number;
  readonly updatedAt: string;
}

const DEFAULT_POLICY_KEY = 'default';

@Injectable()
export class SuperadminSecurityPasswordPolicyReadRepository {
  private seededPolicy: SuperadminSecurityPasswordPolicyRecord | null = null;
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSecurityPasswordPolicyInternalException(
      'SECURITY.PASSWORD_POLICY.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for password policy.',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource);
  }

  /**
   * @description Seeds password policy strictly for offline unit test harnesses.
   */
  seed(policy: SuperadminSecurityPasswordPolicyRecord | null): void {
    this.seededPolicy = policy;
    this.seeded = true;
  }

  /**
   * @description Reads the persisted password policy from PostgreSQL.
   */
  async getPolicyAsync(): Promise<SuperadminSecurityPasswordPolicyRecord | null> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_security_password_policy_records
           WHERE policy_key = $1 AND deleted_at IS NULL LIMIT 1`,
          [DEFAULT_POLICY_KEY],
        )) as Array<{ payload: SuperadminSecurityPasswordPolicyRecord }>;
        return rows[0]?.payload ?? null;
      } catch (err) {
        if (err instanceof SuperadminSecurityPasswordPolicyInternalException) throw err;
        throw new SuperadminSecurityPasswordPolicyInternalException(
          'SECURITY.PASSWORD_POLICY.QUERY_FAILED',
          'Failed to query password policy from PostgreSQL.',
        );
      }
    }
    return this.seededPolicy;
  }

  /**
   * @description Upserts the password policy in PostgreSQL.
   */
  async savePolicyAsync(
    policy: SuperadminSecurityPasswordPolicyRecord,
  ): Promise<SuperadminSecurityPasswordPolicyRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_security_password_policy_records (policy_key, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (policy_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
          [DEFAULT_POLICY_KEY, JSON.stringify(policy)],
        );
        return policy;
      } catch (err) {
        if (err instanceof SuperadminSecurityPasswordPolicyInternalException) throw err;
        throw new SuperadminSecurityPasswordPolicyInternalException(
          'SECURITY.PASSWORD_POLICY.PERSIST_FAILED',
          'Failed to persist password policy in PostgreSQL.',
        );
      }
    }
    this.seededPolicy = policy;
    return policy;
  }
}
