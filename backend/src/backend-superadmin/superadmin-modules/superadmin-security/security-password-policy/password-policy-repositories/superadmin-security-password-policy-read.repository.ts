// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin password policy.
// FLOW: SuperadminSecurityPasswordPolicyService -> SuperadminSecurityPasswordPolicyReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_SECURITY_PASSWORD_POLICY_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-constants/superadmin-security-password-policy-constants.js';
import { SuperadminSecurityPasswordPolicyInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-exceptions/superadmin-security-password-policy-exceptions.js';
import {
  PASSWORD_POLICY_SELECT_COLUMNS,
  appendPasswordPolicyAuditAndOutbox,
  mapPasswordPolicyPgError,
  mapPasswordPolicyRow,
  type PasswordPolicyRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-repositories/superadmin-security-password-policy-helpers.js';
import type {
  PasswordPolicyAuditMeta,
  SuperadminSecurityPasswordPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-types/superadmin-security-password-policy-types.js';

export type { PasswordPolicyAuditMeta, SuperadminSecurityPasswordPolicyRecord };

const { DEFAULT_POLICY_KEY } = SUPERADMIN_SECURITY_PASSWORD_POLICY_CONSTANTS;

@Injectable()
export class SuperadminSecurityPasswordPolicyReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSecurityPasswordPolicyInternalException(
      'SECURITY.PASSWORD_POLICY.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for password policy.',
      'errors.datasource_unavailable',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  async getPolicyAsync(): Promise<Partial<SuperadminSecurityPasswordPolicyRecord> | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${PASSWORD_POLICY_SELECT_COLUMNS} FROM public.superadmin_security_password_policy_records WHERE policy_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_POLICY_KEY],
      )) as PasswordPolicyRow[];
      return rows[0] ? mapPasswordPolicyRow(rows[0]) : null;
    } catch (err) {
      mapPasswordPolicyPgError(
        err,
        'SECURITY.PASSWORD_POLICY.QUERY_FAILED',
        'Failed to query password policy from PostgreSQL.',
      );
    }
  }

  async savePolicyAsync(
    policy: SuperadminSecurityPasswordPolicyRecord,
    auditMeta?: PasswordPolicyAuditMeta,
  ): Promise<SuperadminSecurityPasswordPolicyRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_security_password_policy_records (
             policy_key, upper, symbol, length, expiry, require_numbers,
             require_lowercase, prevent_history_count, hashing_algorithm, updated_at, deleted_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NULL)
           ON CONFLICT (policy_key) DO UPDATE SET
             upper = EXCLUDED.upper, symbol = EXCLUDED.symbol, length = EXCLUDED.length,
             expiry = EXCLUDED.expiry, require_numbers = EXCLUDED.require_numbers,
             require_lowercase = EXCLUDED.require_lowercase,
             prevent_history_count = EXCLUDED.prevent_history_count,
             hashing_algorithm = EXCLUDED.hashing_algorithm,
             updated_at = NOW(), deleted_at = NULL`,
          [
            DEFAULT_POLICY_KEY,
            Boolean(policy.upper),
            Boolean(policy.symbol),
            Number(policy.length),
            Number(policy.expiry),
            Boolean(policy.requireNumbers),
            Boolean(policy.requireLowercase),
            Number(policy.preventHistoryCount),
            policy.hashingAlgorithm,
          ],
        );
        if (auditMeta) {
          await appendPasswordPolicyAuditAndOutbox(tx, 'PASSWORD_POLICY_UPDATED', auditMeta, {
            upper: policy.upper,
            symbol: policy.symbol,
            length: policy.length,
            expiry: policy.expiry,
            requireNumbers: policy.requireNumbers,
            requireLowercase: policy.requireLowercase,
            preventHistoryCount: policy.preventHistoryCount,
            hashingAlgorithm: policy.hashingAlgorithm,
          });
        }
      });
      return policy;
    } catch (err) {
      mapPasswordPolicyPgError(
        err,
        'SECURITY.PASSWORD_POLICY.PERSIST_FAILED',
        'Failed to persist password policy in PostgreSQL.',
      );
    }
  }
}
