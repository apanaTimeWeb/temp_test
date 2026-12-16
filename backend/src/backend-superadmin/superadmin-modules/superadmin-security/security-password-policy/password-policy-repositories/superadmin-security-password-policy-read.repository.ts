// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin password policy.
// FLOW: SuperadminSecurityPasswordPolicyService -> SuperadminSecurityPasswordPolicyReadRepository -> PostgreSQL (superadmin_security_password_policy_records, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminSecurityPasswordPolicyInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-exceptions/superadmin-security-password-policy-exceptions.js';

export interface SuperadminSecurityPasswordPolicyRecord {
  readonly upper: boolean;
  readonly symbol: boolean;
  readonly length: number;
  readonly expiry: number;
  readonly requireNumbers: boolean;
  readonly requireLowercase: boolean;
  readonly preventHistoryCount: number;
  readonly hashingAlgorithm: 'Argon2id' | 'bcrypt';
  readonly updatedAt: string;
}

export interface PasswordPolicyAuditMeta {
  readonly actorId: string;
  readonly roleId: string;
  readonly requestId: string;
  readonly ipAddress: string;
}

const DEFAULT_POLICY_KEY = 'default';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const PASSWORD_POLICY_SELECT_COLUMNS =
  'upper, symbol, length, expiry, require_numbers, require_lowercase, prevent_history_count, hashing_algorithm, updated_at';

interface PasswordPolicyRow {
  readonly upper: boolean;
  readonly symbol: boolean;
  readonly length: number;
  readonly expiry: number;
  readonly require_numbers: boolean;
  readonly require_lowercase: boolean;
  readonly prevent_history_count: number;
  readonly hashing_algorithm: SuperadminSecurityPasswordPolicyRecord['hashingAlgorithm'];
  readonly updated_at: Date | string;
}

function mapPasswordPolicyRow(row: PasswordPolicyRow): Partial<SuperadminSecurityPasswordPolicyRecord> {
  return {
    upper: Boolean(row.upper),
    symbol: Boolean(row.symbol),
    length: Number(row.length ?? 10),
    expiry: Number(row.expiry ?? 90),
    requireNumbers: Boolean(row.require_numbers),
    requireLowercase: Boolean(row.require_lowercase),
    preventHistoryCount: Number(row.prevent_history_count ?? 5),
    hashingAlgorithm: row.hashing_algorithm === 'bcrypt' ? 'bcrypt' : 'Argon2id',
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

function normalizeAuditMeta(meta: PasswordPolicyAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

@Injectable()
export class SuperadminSecurityPasswordPolicyReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminSecurityPasswordPolicyInternalException(
      'SECURITY.PASSWORD_POLICY.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for password policy.',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  private async resolveAuditableActorId(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    actorId: string,
  ): Promise<string | null> {
    if (!UUID_REGEX.test(actorId)) return null;
    const rows = (await tx.query(
      `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0 ? actorId : null;
  }

  private async appendAuditAndOutbox(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    operation: string,
    meta: PasswordPolicyAuditMeta,
    newValue: Record<string, unknown>,
  ): Promise<void> {
    const auditableActorId = await this.resolveAuditableActorId(tx, meta.actorId);
    const auditMeta = normalizeAuditMeta(meta);

    await tx.query(
      `INSERT INTO public.audit_logs (
         id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, new_value, ip_address
       ) VALUES (
         $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
         'PASSWORD_POLICY', $5, $6::uuid, $7::jsonb, $8::inet
       )`,
      [
        randomUUID(),
        auditableActorId,
        auditMeta.actorRole,
        operation,
        DEFAULT_POLICY_KEY,
        auditMeta.requestId,
        JSON.stringify(newValue),
        auditMeta.ipAddress,
      ],
    );

    const outboxAggregateId = auditableActorId ?? randomUUID();

    await tx.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload,
         schema_version, available_at, attempt_count, status
       ) VALUES (
         $1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb,
         1, CURRENT_TIMESTAMP, 0, 'PENDING'
       )`,
      [
        randomUUID(),
        randomUUID(),
        `superadmin.security.password_policy.${operation.toLowerCase()}`,
        outboxAggregateId,
        JSON.stringify({ resourceId: DEFAULT_POLICY_KEY, actorId: meta.actorId, ...newValue }),
      ],
    );
  }

  /**
   * @description Reads the persisted password policy from PostgreSQL.
   */
  async getPolicyAsync(): Promise<Partial<SuperadminSecurityPasswordPolicyRecord> | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${PASSWORD_POLICY_SELECT_COLUMNS} FROM public.superadmin_security_password_policy_records
         WHERE policy_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_POLICY_KEY],
      )) as PasswordPolicyRow[];
      return rows[0] ? mapPasswordPolicyRow(rows[0]) : null;
    } catch (err) {
      if (err instanceof SuperadminSecurityPasswordPolicyInternalException) throw err;
      throw new SuperadminSecurityPasswordPolicyInternalException(
        'SECURITY.PASSWORD_POLICY.QUERY_FAILED',
        'Failed to query password policy from PostgreSQL.',
      );
    }
  }

  /**
   * @description Upserts the password policy in PostgreSQL with atomic audit & outbox entries.
   */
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
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NULL)
           ON CONFLICT (policy_key) DO UPDATE SET
             upper = EXCLUDED.upper,
             symbol = EXCLUDED.symbol,
             length = EXCLUDED.length,
             expiry = EXCLUDED.expiry,
             require_numbers = EXCLUDED.require_numbers,
             require_lowercase = EXCLUDED.require_lowercase,
             prevent_history_count = EXCLUDED.prevent_history_count,
             hashing_algorithm = EXCLUDED.hashing_algorithm,
             updated_at = NOW(),
             deleted_at = NULL`,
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
          await this.appendAuditAndOutbox(tx, 'PASSWORD_POLICY_UPDATED', auditMeta, {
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
      if (err instanceof SuperadminSecurityPasswordPolicyInternalException) throw err;
      throw new SuperadminSecurityPasswordPolicyInternalException(
        'SECURITY.PASSWORD_POLICY.PERSIST_FAILED',
        'Failed to persist password policy in PostgreSQL.',
      );
    }
  }
}
