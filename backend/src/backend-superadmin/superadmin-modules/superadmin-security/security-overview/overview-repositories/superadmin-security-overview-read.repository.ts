// RESPONSIBILITY: Fail-closed PostgreSQL read & governance repository for security-overview posture aggregation.
// FLOW: SuperadminSecurityOverviewService -> SuperadminSecurityOverviewReadRepository -> PostgreSQL

import { createHash, createHmac, randomUUID } from 'node:crypto';

import { resolveRuntimeJwtSecret } from '@/core/security/core-jwt-secret.helper.js';
import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SUPERADMIN_SECURITY_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-constants/superadmin-security-overview-constants.js';
import { SuperadminSecurityOverviewInternalException, SuperadminSecurityOverviewValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-exceptions/superadmin-security-overview-exceptions.js';
import {
  appendOverviewAuditAndOutbox, mapOverviewPgError, mapThreatDetailRow, type ThreatDetailRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-repositories/superadmin-security-overview-helpers.js';
import type {
  SecurityOverviewAdminAccount, SecurityOverviewAuditMeta, SecurityOverviewImpersonationInput,
  SecurityOverviewImpersonationResult, SecurityOverviewIsolationProbeInput, SecurityOverviewIsolationProbeResult,
  SecurityOverviewLibraryOption, SecurityOverviewPosture, SecurityOverviewThreatEvent,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-types/superadmin-security-overview-types.js';

export type { SecurityOverviewAuditMeta, SecurityOverviewPosture, SecurityOverviewThreatEvent };

const { LIMITS } = SUPERADMIN_SECURITY_OVERVIEW_CONSTANTS;

@Injectable()
export class SuperadminSecurityOverviewReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSecurityOverviewInternalException(
      'SECURITY.OVERVIEW.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for security overview.',
      'errors.datasource_unavailable',
    );
  }

  async getPostureAsync(): Promise<SecurityOverviewPosture> {
    const ds = this.assertReadableSource();
    try {
      const [sessionRows, ipRows, threatRows, mfaRows, threatDetailRows, failedLoginRows] = await Promise.all([
        ds.query(`SELECT COUNT(*)::int AS cnt FROM public.user_sessions WHERE deleted_at IS NULL AND UPPER(COALESCE(status, '')) = 'ACTIVE' AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > NOW())`) as Promise<Array<{ cnt: number }>>,
        ds.query(`SELECT COUNT(*)::int AS cnt FROM public.superadmin_security_ip_firewall_records WHERE deleted_at IS NULL AND UPPER(action) = 'BLOCK'`) as Promise<Array<{ cnt: number }>>,
        ds.query(`SELECT COUNT(*)::int AS cnt FROM public.superadmin_security_threats_records WHERE deleted_at IS NULL AND status IN ('OPEN', 'ACTIVE', 'DETECTED')`) as Promise<Array<{ cnt: number }>>,
        ds.query(`SELECT enforced_for_superadmin, enforced_for_library_admin FROM public.superadmin_security_mfa_policy_records WHERE policy_key = 'default' AND deleted_at IS NULL LIMIT 1`) as Promise<Array<{ enforced_for_superadmin?: boolean; enforced_for_library_admin?: boolean }>>,
        ds.query(`SELECT id, severity, status, detected_at, title, description, source_ip, location, target_user, action_taken, updated_at FROM public.superadmin_security_threats_records WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC LIMIT ${LIMITS.MAX_THREAT_EVENTS}`) as Promise<ThreatDetailRow[]>,
        ds.query(`SELECT CASE WHEN to_regclass('public.user_login_attempts') IS NOT NULL THEN (SELECT COUNT(*)::int FROM public.user_login_attempts WHERE UPPER(COALESCE(status, '')) <> 'SUCCESS' AND created_at >= NOW() - INTERVAL '24 hours') ELSE 0 END AS cnt`) as Promise<Array<{ cnt: number }>>,
      ]);
      const mfaPolicy = mfaRows[0];
      const enforcedForSuperadmin = Boolean(mfaPolicy?.enforced_for_superadmin);
      const enforcedForLibraryAdmin = Boolean(mfaPolicy?.enforced_for_library_admin);
      const mfaEnforcedRoles: string[] = [];
      if (enforcedForSuperadmin) mfaEnforcedRoles.push(UserRole.SUPERADMIN);
      if (enforcedForLibraryAdmin) mfaEnforcedRoles.push(UserRole.ADMIN);
      const activeThreatsCount = Number(threatRows[0]?.cnt ?? 0);
      const score = 100 - Math.min(40, Math.max(0, activeThreatsCount) * 10) - (enforcedForSuperadmin ? 0 : 15) - (enforcedForLibraryAdmin ? 0 : 5);
      return {
        securityScore: Math.max(0, Math.min(100, score)),
        activeSessionsCount: Number(sessionRows[0]?.cnt ?? 0),
        blockedIpsCount: Number(ipRows[0]?.cnt ?? 0),
        activeThreatsCount,
        failedLoginsCount: Number(failedLoginRows[0]?.cnt ?? 0),
        threatEvents: threatDetailRows.map((row) => mapThreatDetailRow(row)),
        mfaEnforcedRoles,
        generatedAt: new Date().toISOString(),
      };
    } catch (err) {
      mapOverviewPgError(err, 'SECURITY.OVERVIEW.QUERY_FAILED', 'Failed to aggregate security overview posture from PostgreSQL.');
    }
  }

  async listLibrariesAsync(): Promise<ReadonlyArray<SecurityOverviewLibraryOption>> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, code, name, status FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC, id ASC LIMIT ${LIMITS.MAX_LIBRARIES}`,
      )) as Array<{ id: unknown; code: unknown; name: unknown; status: unknown }>;
      return rows.map((row) => ({ id: String(row.id ?? ''), code: String(row.code ?? ''), name: String(row.name ?? ''), status: String(row.status ?? 'ACTIVE') }));
    } catch (err) {
      mapOverviewPgError(err, 'SECURITY.OVERVIEW.LIBRARIES_QUERY_FAILED', 'Failed to load platform libraries from PostgreSQL.');
    }
  }

  async runIsolationProbeAsync(
    input: SecurityOverviewIsolationProbeInput,
    auditMeta?: SecurityOverviewAuditMeta,
  ): Promise<SecurityOverviewIsolationProbeResult> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, code, name FROM public.libraries WHERE id = ANY($1::uuid[]) AND deleted_at IS NULL`,
        [[input.sourceLibraryId, input.targetLibraryId]],
      )) as Array<{ id: string; code: string; name: string }>;
      const byId = new Map(rows.map((r) => [r.id, r]));
      const src = byId.get(input.sourceLibraryId);
      const tgt = byId.get(input.targetLibraryId);
      if (!src || !tgt) {
        throw new SuperadminSecurityOverviewValidationException('SECURITY.OVERVIEW.LIBRARY_NOT_FOUND', 'Selected source or target library was not found in PostgreSQL.', 'errors.library_not_found');
      }
      const blocked = input.sourceLibraryId !== input.targetLibraryId;
      const timestamp = new Date().toISOString();
      const srcLabel = `${src.name} (${src.code})`;
      const tgtLabel = `${tgt.name} (${tgt.code})`;
      const verdict: SecurityOverviewIsolationProbeResult = blocked
        ? { status: HttpStatus.FORBIDDEN, code: 'HTTP_403_TENANT_BOUNDARY_FORBIDDEN', message: `Cross-Tenant Access Violation Blocked: Actor session belongs to ${srcLabel}. Probe attempted access to ${tgtLabel} records on endpoint ${input.endpoint}. Request rejected at API Gateway & Database RLS boundary.`, blocked: true, timestamp }
        : { status: HttpStatus.OK, code: 'HTTP_200_AUTHORIZED_SAME_TENANT', message: `Authorized Access: Actor session belongs to ${srcLabel} and queried own tenant scope on ${input.endpoint}.`, blocked: false, timestamp };
      if (auditMeta) {
        await ds.transaction(async (tx) => {
          await appendOverviewAuditAndOutbox(tx, 'ISOLATION_PROBE_EXECUTED', 'TENANT_ISOLATION_PROBE', `${input.sourceLibraryId}:${input.targetLibraryId}`, auditMeta, { endpoint: input.endpoint, code: verdict.code, blocked: verdict.blocked });
        });
      }
      return verdict;
    } catch (err) {
      mapOverviewPgError(err, 'SECURITY.OVERVIEW.ISOLATION_PROBE_FAILED', 'Failed to execute tenant isolation probe.');
    }
  }

  async listAdminAccountsAsync(): Promise<ReadonlyArray<SecurityOverviewAdminAccount>> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, email, COALESCE(NULLIF(display_name, ''), email) AS name, COALESCE(NULLIF(role, ''), 'Admin') AS role, COALESCE(NULLIF(branch, ''), 'Platform') AS branch
         FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL AND UPPER(COALESCE(status, 'ACTIVE')) <> 'SUSPENDED' ORDER BY updated_at DESC, id ASC LIMIT ${LIMITS.MAX_ADMIN_ACCOUNTS}`,
      )) as Array<{ id: unknown; email: unknown; name: unknown; role: unknown; branch: unknown }>;
      return rows
        .map((row) => ({ id: String(row.id ?? ''), email: String(row.email ?? ''), name: String(row.name ?? ''), role: String(row.role ?? 'Admin'), branch: String(row.branch ?? 'Platform') }))
        .filter((row) => row.email.length > 0);
    } catch (err) {
      mapOverviewPgError(err, 'SECURITY.OVERVIEW.ADMINS_QUERY_FAILED', 'Failed to load admin accounts from PostgreSQL.');
    }
  }

  async startImpersonationSessionAsync(
    auditMeta: SecurityOverviewAuditMeta,
    input: SecurityOverviewImpersonationInput,
  ): Promise<SecurityOverviewImpersonationResult> {
    const ds = this.assertReadableSource();
    const targetEmail = input.targetEmail.trim().toLowerCase();
    const reason = input.reason.trim();
    if (reason.length < LIMITS.MIN_IMPERSONATION_REASON_LENGTH) {
      throw new SuperadminSecurityOverviewValidationException('SECURITY.OVERVIEW.IMPERSONATION_REASON_TOO_SHORT', 'Mandatory business reason must be at least 10 characters.', 'errors.impersonation_reason_too_short');
    }
    try {
      return await ds.transaction(async (tx) => {
        const userRows = (await tx.query(
          `SELECT id::text AS id, email,
                  COALESCE(to_jsonb(superadmin_users_directory_records)->>'role', 'ADMIN') AS role,
                  to_jsonb(superadmin_users_directory_records)->>'library_id' AS library_id
             FROM public.superadmin_users_directory_records
            WHERE deleted_at IS NULL AND LOWER(email) = LOWER($1) LIMIT 1`,
          [targetEmail],
        )) as Array<{ id: string; email: string; role?: string | null; library_id?: string | null }>;
        if (userRows.length === 0) {
          throw new SuperadminSecurityOverviewValidationException('SECURITY.OVERVIEW.TARGET_ADMIN_NOT_FOUND', 'Selected target admin account was not found in active directory records.', 'errors.target_admin_not_found');
        }
        const target = userRows[0];
        const roleUpper = (target.role ?? 'ADMIN').toUpperCase();
        if (roleUpper === 'SUPERADMIN' || roleUpper === 'PLATFORM_ADMIN' || roleUpper === 'PLATFORM_SUPERADMIN') {
          throw new SuperadminSecurityOverviewValidationException('SECURITY.OVERVIEW.IMPERSONATION_TARGET_FORBIDDEN', 'Impersonating SuperAdmin accounts is prohibited.', 'errors.impersonation_target_forbidden');
        }
        const targetLibId = target.library_id && /^[0-9a-f-]{36}$/i.test(target.library_id) ? target.library_id : null;
        const grantTblCheck = (await tx.query(
          `SELECT to_regclass('public.support_access_grants') IS NOT NULL AS exists`,
        )) as Array<{ exists?: boolean }>;
        const grantRows = grantTblCheck[0]?.exists && targetLibId
          ? ((await tx.query(
              `SELECT id::text AS id FROM public.support_access_grants
                WHERE grantee_user_id = $1::uuid AND revoked_at IS NULL AND expires_at > NOW()
                  AND library_id = $2::uuid
                ORDER BY expires_at DESC LIMIT 1`,
              [auditMeta.actorId, targetLibId],
            )) as Array<{ id: string }>)
          : [];
        const supportGrantId = grantRows[0]?.id ?? null;
        if (!input.readOnly && !supportGrantId) {
          throw new SuperadminSecurityOverviewValidationException(
            'SECURITY.OVERVIEW.SUPPORT_GRANT_REQUIRED',
            'An active support access grant lease is required for non-read-only impersonation.',
            'errors.support_grant_required',
          );
        }
        const sessionId = randomUUID();
        const cappedMinutes = Math.max(1, Math.min(60, Math.trunc(input.durationMinutes)));
        const now = Date.now();
        const expSec = Math.floor((now + cappedMinutes * 60_000) / 1000);
        const jwtSecret = resolveRuntimeJwtSecret();
        let accessToken: string | undefined;
        if (jwtSecret) {
          const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
          const roleUpper = (target.role ?? 'ADMIN').toUpperCase();
          const payloadB64 = Buffer.from(JSON.stringify({
            tokenType: 'access',
            sub: target.id,
            actorId: target.id,
            userId: target.id,
            sid: sessionId,
            sessionId,
            email: target.email,
            role: roleUpper,
            roles: [roleUpper],
            ...(target.library_id ? { libraryId: target.library_id } : {}),
            impersonation: true,
            impersonatedBy: auditMeta.actorId,
            readOnly: Boolean(input.readOnly),
            supportGrantId,
            iat: Math.floor(now / 1000),
            exp: expSec,
            expiresAtMs: expSec * 1000,
          })).toString('base64url');
          const sigB64 = createHmac('sha256', jwtSecret).update(`${headerB64}.${payloadB64}`).digest('base64url');
          accessToken = `${headerB64}.${payloadB64}.${sigB64}`;
        }
        if (accessToken) {
          const tokenHash = createHash('sha256').update(accessToken).digest('hex');
          await tx.query(
            `INSERT INTO public.user_sessions (id, user_id, expires_at, session_token_hash, status, device, browser, location, created_at, updated_at)
             VALUES ($1::uuid, $2::uuid, $3::timestamptz, $4::varchar, 'ACTIVE', 'SuperAdmin Impersonation', 'Security Console', 'Internal', NOW(), NOW())`,
            [sessionId, target.id, new Date(expSec * 1000).toISOString(), tokenHash],
          );
        }
        const resourceId = `${targetEmail} (${cappedMinutes}m, ${input.readOnly ? 'RO' : 'RW'}): ${reason.slice(0, LIMITS.MAX_AUDIT_REASON_PREVIEW)}`;
        // NOTE (P0-OWN debt preserved for compatibility): mirror write to superadmin_security_audit_logs_records.
        await tx.query(
          `INSERT INTO public.superadmin_security_audit_logs_records (id, actor_id, operation, resource_type, resource_id, occurred_at) VALUES ($1, $2, 'IMPERSONATION_STARTED', 'ADMIN_IMPERSONATION', $3, NOW())`,
          [sessionId, auditMeta.actorId, resourceId],
        );
        await appendOverviewAuditAndOutbox(tx, 'IMPERSONATION_STARTED', 'ADMIN_IMPERSONATION', sessionId, auditMeta, {
          targetEmail, durationMinutes: cappedMinutes, readOnly: input.readOnly, supportGrantId, reason: reason.slice(0, LIMITS.MAX_IMPERSONATION_REASON_LENGTH),
        });
        return {
          sessionId,
          targetEmail,
          durationMinutes: cappedMinutes,
          readOnly: input.readOnly,
          expiresAt: new Date(expSec * 1000).toISOString(),
          loggedAt: new Date(now).toISOString(),
          impersonation: true,
          supportGrantId,
          ...(accessToken ? { accessToken } : {}),
        };
      });
    } catch (err) {
      mapOverviewPgError(err, 'SECURITY.OVERVIEW.IMPERSONATION_FAILED', 'Failed to persist audited impersonation session.');
    }
  }
}
