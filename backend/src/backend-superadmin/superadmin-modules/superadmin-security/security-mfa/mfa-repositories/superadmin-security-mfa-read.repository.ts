// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin MFA policy, recovery codes, and enrollment directory.
// FLOW: SuperadminSecurityMfaService -> SuperadminSecurityMfaReadRepository -> PostgreSQL (superadmin_security_mfa_policy_records, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import {
  SuperadminSecurityMfaInternalException,
  SuperadminSecurityMfaNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-exceptions/superadmin-security-mfa-exceptions.js';

export type MfaMethodCode = 'TOTP' | 'SMS_OTP' | 'EMAIL_OTP' | 'WEBAUTHN';

export interface SuperadminSecurityMfaPolicyRecord {
  readonly enabled: boolean;
  readonly enforcedForSuperadmin: boolean;
  readonly enforcedForLibraryAdmin: boolean;
  readonly stepUpAuth: boolean;
  readonly allowedMethods: readonly MfaMethodCode[];
  readonly graceLogins: number;
  readonly updatedAt: string;
}

export interface MfaRecoveryCodesRecord {
  readonly codes: readonly string[];
  readonly generatedAt: string;
}

export interface MfaEnrollmentRecord {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: 'SuperAdmin' | 'Admin' | 'BranchManager';
  readonly mfaEnabled: boolean;
  readonly method: string;
  readonly enrolledAt: string;
  readonly lastVerified: string;
  readonly status: 'Enforced' | 'Active' | 'Pending_Grace' | 'Exempt';
}

export interface MfaEnrollmentsPaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface MfaAuditMeta {
  readonly actorId: string;
  readonly roleId: string;
  readonly requestId: string;
  readonly ipAddress: string;
}

const DEFAULT_POLICY_KEY = 'default';
const RECOVERY_CODES_KEY = 'recovery-codes';
const ENROLLMENT_PREFIX = 'enrollment:';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function normalizeAuditMeta(meta: MfaAuditMeta): {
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
export class SuperadminSecurityMfaReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminSecurityMfaInternalException(
      'SECURITY.MFA.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for MFA policy.',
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
    resourceType: string,
    resourceId: string,
    meta: MfaAuditMeta,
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
         $5, $6, $7::uuid, $8::jsonb, $9::inet
       )`,
      [
        randomUUID(),
        auditableActorId,
        auditMeta.actorRole,
        operation,
        resourceType,
        resourceId,
        auditMeta.requestId,
        JSON.stringify(newValue),
        auditMeta.ipAddress,
      ],
    );

    const outboxAggregateId = UUID_REGEX.test(resourceId)
      ? resourceId
      : auditableActorId ?? randomUUID();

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
        `superadmin.security.mfa.${operation.toLowerCase()}`,
        outboxAggregateId,
        JSON.stringify({ resourceId, actorId: meta.actorId, ...newValue }),
      ],
    );
  }

  /**
   * @description Reads the persisted MFA policy from PostgreSQL.
   */
  async getPolicyAsync(): Promise<Partial<SuperadminSecurityMfaPolicyRecord> | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_security_mfa_policy_records
         WHERE policy_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_POLICY_KEY],
      )) as Array<{ payload: Partial<SuperadminSecurityMfaPolicyRecord> }>;
      return rows[0]?.payload ?? null;
    } catch (err) {
      if (err instanceof SuperadminSecurityMfaInternalException) throw err;
      throw new SuperadminSecurityMfaInternalException(
        'SECURITY.MFA.QUERY_FAILED',
        'Failed to query MFA policy from PostgreSQL.',
      );
    }
  }

  /**
   * @description Upserts the MFA policy in PostgreSQL with atomic audit & outbox entries.
   */
  async savePolicyAsync(
    policy: SuperadminSecurityMfaPolicyRecord,
    auditMeta?: MfaAuditMeta,
  ): Promise<SuperadminSecurityMfaPolicyRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_security_mfa_policy_records (policy_key, payload, updated_at, deleted_at)
           VALUES ($1, $2::jsonb, NOW(), NULL)
           ON CONFLICT (policy_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
          [DEFAULT_POLICY_KEY, JSON.stringify(policy)],
        );
        if (auditMeta) {
          await this.appendAuditAndOutbox(tx, 'MFA_POLICY_UPDATED', 'MFA_POLICY', DEFAULT_POLICY_KEY, auditMeta, {
            enabled: policy.enabled,
            enforcedForSuperadmin: policy.enforcedForSuperadmin,
            enforcedForLibraryAdmin: policy.enforcedForLibraryAdmin,
            stepUpAuth: policy.stepUpAuth,
            allowedMethods: policy.allowedMethods,
            graceLogins: policy.graceLogins,
          });
        }
      });
      return policy;
    } catch (err) {
      if (err instanceof SuperadminSecurityMfaInternalException) throw err;
      throw new SuperadminSecurityMfaInternalException(
        'SECURITY.MFA.PERSIST_FAILED',
        'Failed to persist MFA policy in PostgreSQL.',
      );
    }
  }

  /**
   * @description Reads persisted break-glass recovery codes record from PostgreSQL.
   */
  async getRecoveryCodesAsync(): Promise<MfaRecoveryCodesRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_security_mfa_policy_records
         WHERE policy_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [RECOVERY_CODES_KEY],
      )) as Array<{ payload: MfaRecoveryCodesRecord }>;
      return rows[0]?.payload ?? null;
    } catch (err) {
      if (err instanceof SuperadminSecurityMfaInternalException) throw err;
      throw new SuperadminSecurityMfaInternalException(
        'SECURITY.MFA.RECOVERY_CODES_QUERY_FAILED',
        'Failed to query emergency recovery codes from PostgreSQL.',
      );
    }
  }

  /**
   * @description Persists regenerated emergency recovery codes in PostgreSQL with audit & outbox entries.
   */
  async saveRecoveryCodesAsync(
    record: MfaRecoveryCodesRecord,
    auditMeta: MfaAuditMeta,
  ): Promise<MfaRecoveryCodesRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_security_mfa_policy_records (policy_key, payload, updated_at, deleted_at)
           VALUES ($1, $2::jsonb, NOW(), NULL)
           ON CONFLICT (policy_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
          [RECOVERY_CODES_KEY, JSON.stringify(record)],
        );
        await this.appendAuditAndOutbox(
          tx,
          'MFA_RECOVERY_CODES_REGENERATED',
          'MFA_RECOVERY_CODES',
          RECOVERY_CODES_KEY,
          auditMeta,
          { count: record.codes.length, generatedAt: record.generatedAt },
        );
      });
      return record;
    } catch (err) {
      if (err instanceof SuperadminSecurityMfaInternalException) throw err;
      throw new SuperadminSecurityMfaInternalException(
        'SECURITY.MFA.RECOVERY_CODES_PERSIST_FAILED',
        'Failed to persist regenerated recovery codes in PostgreSQL.',
      );
    }
  }

  /**
   * @description Queries paginated administrator MFA enrollment rows from PostgreSQL.
   */
  async findEnrollmentsAsync(query: {
    page: number;
    limit: number;
    role: 'All' | 'SuperAdmin' | 'Admin';
    search?: string;
  }): Promise<{ items: MfaEnrollmentRecord[]; meta: MfaEnrollmentsPaginationMeta }> {
    const ds = this.assertReadableSource();
    const page = Math.max(1, query.page);
    const limit = Math.min(100, Math.max(1, query.limit));
    const offset = (page - 1) * limit;

    try {
      const conditions: string[] = ['policy_key LIKE $1', 'deleted_at IS NULL'];
      const params: unknown[] = [`${ENROLLMENT_PREFIX}%`];

      if (query.role !== 'All') {
        params.push(query.role);
        conditions.push(`COALESCE(payload->>'role', '') = $${params.length}`);
      }
      if (query.search?.trim()) {
        params.push(`%${escapeLikePattern(query.search.trim())}%`);
        conditions.push(
          `(COALESCE(payload->>'name', '') ILIKE $${params.length} ESCAPE '\\' OR COALESCE(payload->>'email', '') ILIKE $${params.length} ESCAPE '\\')`,
        );
      }

      const whereClause = `WHERE ${conditions.join(' AND ')}`;
      const countRows = (await ds.query(
        `SELECT COUNT(*)::int AS total
         FROM public.superadmin_security_mfa_policy_records
         ${whereClause}`,
        params,
      )) as Array<{ total: number }>;

      const total = Number(countRows[0]?.total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const dataParams = [...params, limit, offset];
      const rows = (await ds.query(
        `SELECT policy_key, payload
         FROM public.superadmin_security_mfa_policy_records
         ${whereClause}
         ORDER BY updated_at DESC, policy_key ASC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      )) as Array<{ policy_key: string; payload: MfaEnrollmentRecord }>;

      const items: MfaEnrollmentRecord[] = rows.map((r) => ({
        ...r.payload,
        id: r.payload.id || r.policy_key.slice(ENROLLMENT_PREFIX.length),
      }));

      return {
        items,
        meta: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      };
    } catch (err) {
      if (err instanceof SuperadminSecurityMfaInternalException) throw err;
      throw new SuperadminSecurityMfaInternalException(
        'SECURITY.MFA.ENROLLMENTS_QUERY_FAILED',
        'Failed to query MFA enrollment records from PostgreSQL.',
      );
    }
  }

  /**
   * @description Records an MFA test-auth challenge on an enrolled administrator with atomic audit & outbox entries.
   */
  async recordTestAuthAsync(
    id: string,
    auditMeta: MfaAuditMeta,
  ): Promise<{ challenged: true; id: string; lastVerified: string; email: string }> {
    const ds = this.assertReadableSource();
    const policyKey = `${ENROLLMENT_PREFIX}${id.trim()}`;
    const lastVerified = new Date().toISOString();

    try {
      return await ds.transaction(async (tx) => {
        const rows = (await tx.query(
          `UPDATE public.superadmin_security_mfa_policy_records
           SET payload = payload || jsonb_build_object('lastVerified', $2::text),
               updated_at = NOW()
           WHERE policy_key = $1 AND deleted_at IS NULL
           RETURNING policy_key, payload`,
          [policyKey, lastVerified],
        )) as Array<{ policy_key: string; payload: Record<string, unknown> }>;

        if (rows.length === 0) {
          throw new SuperadminSecurityMfaNotFoundException(
            'SECURITY.MFA.ENROLLMENT_NOT_FOUND',
            `MFA enrollment record ${id} was not found.`,
          );
        }

        const email = String(rows[0].payload?.email ?? '');
        await this.appendAuditAndOutbox(tx, 'MFA_TEST_AUTH_CHALLENGED', 'MFA_ENROLLMENT', id, auditMeta, {
          email,
          lastVerified,
        });

        return { challenged: true as const, id, lastVerified, email };
      });
    } catch (err) {
      if (
        err instanceof SuperadminSecurityMfaNotFoundException ||
        err instanceof SuperadminSecurityMfaInternalException
      ) {
        throw err;
      }
      throw new SuperadminSecurityMfaInternalException(
        'SECURITY.MFA.TEST_AUTH_FAILED',
        'Failed to record MFA test-auth challenge in PostgreSQL.',
      );
    }
  }
}
