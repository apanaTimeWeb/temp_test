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

const MFA_POLICY_SELECT_COLUMNS =
  'enabled, enforced_for_superadmin, enforced_for_library_admin, step_up_auth, allowed_methods, grace_logins, updated_at';

const MFA_RECOVERY_SELECT_COLUMNS = 'recovery_codes, generated_at';

const MFA_ENROLLMENT_SELECT_COLUMNS =
  'policy_key, enrollment_id, name, email, role, mfa_enabled, method, enrolled_at, last_verified, status';

interface MfaPolicyRow {
  readonly enabled: boolean;
  readonly enforced_for_superadmin: boolean;
  readonly enforced_for_library_admin: boolean;
  readonly step_up_auth: boolean;
  readonly allowed_methods: readonly MfaMethodCode[] | string;
  readonly grace_logins: number;
  readonly updated_at: Date | string;
}

interface MfaRecoveryRow {
  readonly recovery_codes: readonly string[] | string | null;
  readonly generated_at: string | null;
}

interface MfaEnrollmentRow {
  readonly policy_key: string;
  readonly enrollment_id: string | null;
  readonly name: string | null;
  readonly email: string | null;
  readonly role: MfaEnrollmentRecord['role'] | null;
  readonly mfa_enabled: boolean;
  readonly method: string | null;
  readonly enrolled_at: string | null;
  readonly last_verified: string | null;
  readonly status: MfaEnrollmentRecord['status'] | null;
}

function parseStringArray<T extends string>(val: readonly T[] | string | null | undefined): readonly T[] {
  if (val == null) return [];
  if (typeof val === 'string') return JSON.parse(val) as readonly T[];
  return Array.isArray(val) ? val : [];
}

function mapMfaPolicyRow(row: MfaPolicyRow): Partial<SuperadminSecurityMfaPolicyRecord> {
  return {
    enabled: Boolean(row.enabled),
    enforcedForSuperadmin: Boolean(row.enforced_for_superadmin),
    enforcedForLibraryAdmin: Boolean(row.enforced_for_library_admin),
    stepUpAuth: Boolean(row.step_up_auth),
    allowedMethods: parseStringArray<MfaMethodCode>(row.allowed_methods),
    graceLogins: Number(row.grace_logins ?? 3),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

function mapMfaRecoveryRow(row: MfaRecoveryRow): MfaRecoveryCodesRecord {
  return {
    codes: parseStringArray<string>(row.recovery_codes),
    generatedAt: row.generated_at ?? new Date().toISOString(),
  };
}

function mapMfaEnrollmentRow(row: MfaEnrollmentRow): MfaEnrollmentRecord {
  return {
    id: row.enrollment_id || row.policy_key.slice(ENROLLMENT_PREFIX.length),
    name: row.name ?? '',
    email: row.email ?? '',
    role: row.role ?? 'Admin',
    mfaEnabled: Boolean(row.mfa_enabled),
    method: row.method ?? 'TOTP',
    enrolledAt: row.enrolled_at ?? '',
    lastVerified: row.last_verified ?? '',
    status: row.status ?? 'Pending_Grace',
  };
}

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
        `SELECT ${MFA_POLICY_SELECT_COLUMNS} FROM public.superadmin_security_mfa_policy_records
         WHERE policy_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_POLICY_KEY],
      )) as MfaPolicyRow[];
      return rows[0] ? mapMfaPolicyRow(rows[0]) : null;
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
          `INSERT INTO public.superadmin_security_mfa_policy_records (
             policy_key, enabled, enforced_for_superadmin, enforced_for_library_admin,
             step_up_auth, allowed_methods, grace_logins, updated_at, deleted_at
           )
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, NOW(), NULL)
           ON CONFLICT (policy_key) DO UPDATE SET
             enabled = EXCLUDED.enabled,
             enforced_for_superadmin = EXCLUDED.enforced_for_superadmin,
             enforced_for_library_admin = EXCLUDED.enforced_for_library_admin,
             step_up_auth = EXCLUDED.step_up_auth,
             allowed_methods = EXCLUDED.allowed_methods,
             grace_logins = EXCLUDED.grace_logins,
             updated_at = NOW(),
             deleted_at = NULL`,
          [
            DEFAULT_POLICY_KEY,
            Boolean(policy.enabled),
            Boolean(policy.enforcedForSuperadmin),
            Boolean(policy.enforcedForLibraryAdmin),
            Boolean(policy.stepUpAuth),
            JSON.stringify(policy.allowedMethods ?? []),
            Number(policy.graceLogins ?? 3),
          ],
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
        `SELECT ${MFA_RECOVERY_SELECT_COLUMNS} FROM public.superadmin_security_mfa_policy_records
         WHERE policy_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [RECOVERY_CODES_KEY],
      )) as MfaRecoveryRow[];
      return rows[0] ? mapMfaRecoveryRow(rows[0]) : null;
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
          `INSERT INTO public.superadmin_security_mfa_policy_records (policy_key, recovery_codes, generated_at, updated_at, deleted_at)
           VALUES ($1, $2::jsonb, $3, NOW(), NULL)
           ON CONFLICT (policy_key) DO UPDATE SET
             recovery_codes = EXCLUDED.recovery_codes,
             generated_at = EXCLUDED.generated_at,
             updated_at = NOW(),
             deleted_at = NULL`,
          [RECOVERY_CODES_KEY, JSON.stringify(record.codes ?? []), record.generatedAt],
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
        conditions.push(`COALESCE(role, '') = $${params.length}`);
      }
      if (query.search?.trim()) {
        params.push(`%${escapeLikePattern(query.search.trim())}%`);
        conditions.push(
          `(COALESCE(name, '') ILIKE $${params.length} ESCAPE '\\' OR COALESCE(email, '') ILIKE $${params.length} ESCAPE '\\')`,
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
        `SELECT ${MFA_ENROLLMENT_SELECT_COLUMNS}
         FROM public.superadmin_security_mfa_policy_records
         ${whereClause}
         ORDER BY updated_at DESC, policy_key ASC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      )) as MfaEnrollmentRow[];

      const items: MfaEnrollmentRecord[] = rows.map((r) => mapMfaEnrollmentRow(r));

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
           SET last_verified = $2,
               updated_at = NOW()
           WHERE policy_key = $1 AND deleted_at IS NULL
           RETURNING policy_key, email`,
          [policyKey, lastVerified],
        )) as Array<{ policy_key: string; email?: string | null }>;

        if (rows.length === 0) {
          throw new SuperadminSecurityMfaNotFoundException(
            'SECURITY.MFA.ENROLLMENT_NOT_FOUND',
            `MFA enrollment record ${id} was not found.`,
          );
        }

        const email = String(rows[0].email ?? '');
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
