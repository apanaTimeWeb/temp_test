// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin login security policy.
// FLOW: SuperadminSecurityLoginSecurityService -> SuperadminSecurityLoginSecurityReadRepository -> PostgreSQL (superadmin_security_login_policy_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminSecurityLoginSecurityInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-exceptions/superadmin-security-login-security-exceptions.js';

export interface SuperadminSecurityLoginPolicyRecord {
  readonly maxFailed: number;
  readonly lockDuration: number;
  readonly sessionTimeout: number;
  readonly forceLogout: boolean;
  readonly updatedAt: string;
}

const DEFAULT_POLICY_KEY = 'default';

@Injectable()
export class SuperadminSecurityLoginSecurityReadRepository {
  private seededPolicy: SuperadminSecurityLoginPolicyRecord | null = null;
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSecurityLoginSecurityInternalException(
      'SECURITY.LOGIN.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for login security policy.',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource);
  }

  /**
   * @description Seeds login security policy strictly for offline unit test harnesses.
   */
  seed(policy: SuperadminSecurityLoginPolicyRecord | null): void {
    this.seededPolicy = policy;
    this.seeded = true;
  }

  /**
   * @description Reads the persisted login security policy from PostgreSQL.
   */
  async getPolicyAsync(): Promise<SuperadminSecurityLoginPolicyRecord | null> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_security_login_policy_records
           WHERE policy_key = $1 AND deleted_at IS NULL LIMIT 1`,
          [DEFAULT_POLICY_KEY],
        )) as Array<{ payload: SuperadminSecurityLoginPolicyRecord }>;
        return rows[0]?.payload ?? null;
      } catch (err) {
        if (err instanceof SuperadminSecurityLoginSecurityInternalException) throw err;
        throw new SuperadminSecurityLoginSecurityInternalException(
          'SECURITY.LOGIN.QUERY_FAILED',
          'Failed to query login security policy from PostgreSQL.',
        );
      }
    }
    return this.seededPolicy;
  }

  /**
   * @description Upserts the login security policy in PostgreSQL.
   */
  async savePolicyAsync(
    policy: SuperadminSecurityLoginPolicyRecord,
  ): Promise<SuperadminSecurityLoginPolicyRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_security_login_policy_records (policy_key, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (policy_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
          [DEFAULT_POLICY_KEY, JSON.stringify(policy)],
        );
        return policy;
      } catch (err) {
        if (err instanceof SuperadminSecurityLoginSecurityInternalException) throw err;
        throw new SuperadminSecurityLoginSecurityInternalException(
          'SECURITY.LOGIN.PERSIST_FAILED',
          'Failed to persist login security policy in PostgreSQL.',
        );
      }
    }
    this.seededPolicy = policy;
    return policy;
  }
}
