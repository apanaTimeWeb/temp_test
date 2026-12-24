// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin MFA policy, recovery codes, and enrollments.
// FLOW: SuperadminSecurityMfaService -> SuperadminSecurityMfaReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_SECURITY_MFA_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-constants/superadmin-security-mfa-constants.js';
import { SuperadminSecurityMfaInternalException, SuperadminSecurityMfaNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-exceptions/superadmin-security-mfa-exceptions.js';
import {
  MFA_ENROLLMENT_SELECT_COLUMNS, MFA_POLICY_SELECT_COLUMNS, MFA_RECOVERY_SELECT_COLUMNS,
  appendMfaAuditAndOutbox, buildEnrollmentWhere, mapMfaEnrollmentRow, mapMfaPgError,
  mapMfaPolicyRow, mapMfaRecoveryRow, type MfaEnrollmentRow, type MfaPolicyRow, type MfaRecoveryRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-repositories/superadmin-security-mfa-helpers.js';
import type {
  MfaAuditMeta, MfaEnrollmentRecord, MfaEnrollmentsPaginationMeta, MfaEnrollmentsQueryInput,
  MfaMethodCode, MfaRecoveryCodesRecord, MfaTestAuthResult, SuperadminSecurityMfaPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-types/superadmin-security-mfa-types.js';

export type { MfaAuditMeta, MfaEnrollmentRecord, MfaEnrollmentsPaginationMeta, MfaMethodCode, MfaRecoveryCodesRecord, SuperadminSecurityMfaPolicyRecord };

const { DEFAULT_POLICY_KEY, RECOVERY_CODES_KEY, ENROLLMENT_PREFIX, PAGINATION } = SUPERADMIN_SECURITY_MFA_CONSTANTS;

@Injectable()
export class SuperadminSecurityMfaReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSecurityMfaInternalException(
      'SECURITY.MFA.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for MFA policy.',
      'errors.datasource_unavailable',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  async getPolicyAsync(): Promise<Partial<SuperadminSecurityMfaPolicyRecord> | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${MFA_POLICY_SELECT_COLUMNS} FROM public.superadmin_security_mfa_policy_records WHERE policy_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_POLICY_KEY],
      )) as MfaPolicyRow[];
      return rows[0] ? mapMfaPolicyRow(rows[0]) : null;
    } catch (err) {
      mapMfaPgError(err, 'SECURITY.MFA.QUERY_FAILED', 'Failed to query MFA policy from PostgreSQL.');
    }
  }

  async savePolicyAsync(policy: SuperadminSecurityMfaPolicyRecord, auditMeta?: MfaAuditMeta): Promise<SuperadminSecurityMfaPolicyRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_security_mfa_policy_records (
             policy_key, enabled, enforced_for_superadmin, enforced_for_library_admin,
             step_up_auth, allowed_methods, grace_logins, updated_at, deleted_at
           ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, NOW(), NULL)
           ON CONFLICT (policy_key) DO UPDATE SET
             enabled = EXCLUDED.enabled, enforced_for_superadmin = EXCLUDED.enforced_for_superadmin,
             enforced_for_library_admin = EXCLUDED.enforced_for_library_admin,
             step_up_auth = EXCLUDED.step_up_auth, allowed_methods = EXCLUDED.allowed_methods,
             grace_logins = EXCLUDED.grace_logins, updated_at = NOW(), deleted_at = NULL`,
          [DEFAULT_POLICY_KEY, Boolean(policy.enabled), Boolean(policy.enforcedForSuperadmin), Boolean(policy.enforcedForLibraryAdmin), Boolean(policy.stepUpAuth), JSON.stringify(policy.allowedMethods ?? []), Number(policy.graceLogins ?? SUPERADMIN_SECURITY_MFA_CONSTANTS.DEFAULT_VALUES.graceLogins)],
        );
        if (auditMeta) {
          await appendMfaAuditAndOutbox(tx, 'MFA_POLICY_UPDATED', 'MFA_POLICY', DEFAULT_POLICY_KEY, auditMeta, {
            enabled: policy.enabled, enforcedForSuperadmin: policy.enforcedForSuperadmin,
            enforcedForLibraryAdmin: policy.enforcedForLibraryAdmin, stepUpAuth: policy.stepUpAuth,
            allowedMethods: policy.allowedMethods, graceLogins: policy.graceLogins,
          });
        }
      });
      return policy;
    } catch (err) {
      mapMfaPgError(err, 'SECURITY.MFA.PERSIST_FAILED', 'Failed to persist MFA policy in PostgreSQL.');
    }
  }

  async getRecoveryCodesAsync(): Promise<MfaRecoveryCodesRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${MFA_RECOVERY_SELECT_COLUMNS} FROM public.superadmin_security_mfa_policy_records WHERE policy_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [RECOVERY_CODES_KEY],
      )) as MfaRecoveryRow[];
      return rows[0] ? mapMfaRecoveryRow(rows[0]) : null;
    } catch (err) {
      mapMfaPgError(err, 'SECURITY.MFA.RECOVERY_CODES_QUERY_FAILED', 'Failed to query recovery codes.');
    }
  }

  async saveRecoveryCodesAsync(record: MfaRecoveryCodesRecord, auditMeta: MfaAuditMeta): Promise<MfaRecoveryCodesRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_security_mfa_policy_records (policy_key, recovery_codes, generated_at, updated_at, deleted_at)
           VALUES ($1, $2::jsonb, $3, NOW(), NULL)
           ON CONFLICT (policy_key) DO UPDATE SET
             recovery_codes = EXCLUDED.recovery_codes, generated_at = EXCLUDED.generated_at,
             updated_at = NOW(), deleted_at = NULL`,
          [RECOVERY_CODES_KEY, JSON.stringify(record.codes ?? []), record.generatedAt],
        );
        await appendMfaAuditAndOutbox(tx, 'MFA_RECOVERY_CODES_REGENERATED', 'MFA_RECOVERY_CODES', RECOVERY_CODES_KEY, auditMeta, { count: record.codes.length, generatedAt: record.generatedAt });
      });
      return record;
    } catch (err) {
      mapMfaPgError(err, 'SECURITY.MFA.RECOVERY_CODES_PERSIST_FAILED', 'Failed to persist recovery codes.');
    }
  }

  async findEnrollmentsAsync(query: MfaEnrollmentsQueryInput): Promise<{ items: MfaEnrollmentRecord[]; meta: MfaEnrollmentsPaginationMeta }> {
    const ds = this.assertReadableSource();
    const page = Math.min(PAGINATION.MAX_PAGE, Math.max(1, query.page));
    const limit = Math.min(PAGINATION.MAX_LIMIT, Math.max(1, query.limit));
    const offset = (page - 1) * limit;
    try {
      const { whereClause, params } = buildEnrollmentWhere(query);
      const dataParams = [...params, limit, offset];
      const [countRows, rows] = await Promise.all([
        ds.query(`SELECT COUNT(*)::int AS total FROM public.superadmin_security_mfa_policy_records ${whereClause}`, params) as Promise<Array<{ total: number }>>,
        ds.query(
          `SELECT ${MFA_ENROLLMENT_SELECT_COLUMNS} FROM public.superadmin_security_mfa_policy_records ${whereClause} ORDER BY updated_at DESC, policy_key ASC LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
          dataParams,
        ) as Promise<MfaEnrollmentRow[]>,
      ]);
      const total = Number(countRows[0]?.total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        items: rows.map((r) => mapMfaEnrollmentRow(r)),
        meta: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
      };
    } catch (err) {
      mapMfaPgError(err, 'SECURITY.MFA.ENROLLMENTS_QUERY_FAILED', 'Failed to query MFA enrollments.');
    }
  }

  async recordTestAuthAsync(id: string, auditMeta: MfaAuditMeta): Promise<MfaTestAuthResult> {
    const ds = this.assertReadableSource();
    const policyKey = `${ENROLLMENT_PREFIX}${id.trim()}`;
    const lastVerified = new Date().toISOString();
    try {
      return await ds.transaction(async (tx) => {
        const raw = await tx.query(
          `UPDATE public.superadmin_security_mfa_policy_records SET last_verified = $2, updated_at = NOW() WHERE policy_key = $1 AND deleted_at IS NULL RETURNING policy_key, email`,
          [policyKey, lastVerified],
        );
        const rows = (Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : raw) as Array<{ policy_key: string; email?: string | null }>;
        if (rows.length === 0) {
          throw new SuperadminSecurityMfaNotFoundException('SECURITY.MFA.ENROLLMENT_NOT_FOUND', `MFA enrollment record ${id} was not found.`, 'errors.enrollment_not_found');
        }
        const email = String(rows[0].email ?? '');
        await appendMfaAuditAndOutbox(tx, 'MFA_TEST_AUTH_CHALLENGED', 'MFA_ENROLLMENT', id, auditMeta, { email, lastVerified });
        return { challenged: true as const, id, lastVerified, email };
      });
    } catch (err) {
      mapMfaPgError(err, 'SECURITY.MFA.TEST_AUTH_FAILED', 'Failed to record MFA test-auth challenge.');
    }
  }
}
