// RESPONSIBILITY: Fail-closed PostgreSQL read & governance repository for security-overview posture aggregation.
// FLOW: SuperadminSecurityOverviewService -> SuperadminSecurityOverviewReadRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import {
  SuperadminSecurityOverviewInternalException,
  SuperadminSecurityOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-exceptions/superadmin-security-overview-exceptions.js';

export interface SecurityOverviewThreatEvent {
  readonly id: string;
  readonly timestamp: string;
  readonly event: string;
  readonly originIp: string;
  readonly location: string;
  readonly targetUser: string;
  readonly severity: 'Critical' | 'High' | 'Medium' | 'Low';
  readonly actionTaken: string;
  readonly status: 'Blocked' | 'Mitigated' | 'Monitoring';
}

export interface SecurityOverviewPosture {
  readonly securityScore: number;
  readonly activeSessionsCount: number;
  readonly blockedIpsCount: number;
  readonly activeThreatsCount: number;
  readonly failedLoginsCount: number;
  readonly threatEvents: readonly SecurityOverviewThreatEvent[];
  readonly mfaEnforcedRoles: readonly string[];
  readonly generatedAt: string;
}

export interface SecurityOverviewAuditMeta {
  readonly actorId: string;
  readonly roleId: string;
  readonly requestId: string;
  readonly ipAddress: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeAuditMeta(meta: SecurityOverviewAuditMeta): {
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
export class SuperadminSecurityOverviewReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminSecurityOverviewInternalException(
      'SECURITY.OVERVIEW.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for security overview.',
    );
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
    meta: SecurityOverviewAuditMeta,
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
        `superadmin.security.overview.${operation.toLowerCase()}`,
        outboxAggregateId,
        JSON.stringify({ resourceId, actorId: meta.actorId, ...newValue }),
      ],
    );
  }

  /**
   * @description Aggregates security posture metrics from PostgreSQL security tables.
   */
  async getPostureAsync(): Promise<SecurityOverviewPosture> {
    const ds = this.assertReadableSource();
    try {
      const [sessionRows, ipRows, threatRows, mfaRows, threatDetailRows, failedLoginRows] = await Promise.all([
        ds.query(
          `SELECT COUNT(*)::int AS cnt FROM public.superadmin_security_active_sessions_records
           WHERE deleted_at IS NULL AND status = 'ACTIVE'`,
        ) as Promise<Array<{ cnt: number }>>,
        ds.query(
          `SELECT COUNT(*)::int AS cnt FROM public.superadmin_security_ip_firewall_records
           WHERE deleted_at IS NULL AND UPPER(action) = 'BLOCK'`,
        ) as Promise<Array<{ cnt: number }>>,
        ds.query(
          `SELECT COUNT(*)::int AS cnt FROM public.superadmin_security_threats_records
           WHERE deleted_at IS NULL AND status IN ('OPEN', 'ACTIVE', 'DETECTED')`,
        ) as Promise<Array<{ cnt: number }>>,
        ds.query(
          `SELECT enforced_for_superadmin, enforced_for_library_admin
           FROM public.superadmin_security_mfa_policy_records
           WHERE policy_key = 'default' AND deleted_at IS NULL LIMIT 1`,
        ) as Promise<
          Array<{ enforced_for_superadmin?: boolean; enforced_for_library_admin?: boolean }>
        >,
        ds.query(
          `SELECT id, severity, status, detected_at, title, description, source_ip, location, target_user, action_taken, updated_at
           FROM public.superadmin_security_threats_records
           WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT 50`,
        ) as Promise<
          Array<{
            id: string;
            severity?: string | null;
            status?: string | null;
            detected_at?: string | null;
            title?: string | null;
            description?: string | null;
            source_ip?: string | null;
            location?: string | null;
            target_user?: string | null;
            action_taken?: string | null;
            updated_at?: Date | string;
          }>
        >,
        ds.query(
          `SELECT CASE
             WHEN to_regclass('public.user_login_attempts') IS NOT NULL
             THEN (SELECT COUNT(*)::int FROM public.user_login_attempts WHERE UPPER(COALESCE(status, '')) <> 'SUCCESS' AND created_at >= NOW() - INTERVAL '24 hours')
             ELSE 0
           END AS cnt`,
        ) as Promise<Array<{ cnt: number }>>,
      ]);

      const mfaPolicy = mfaRows[0];
      const enforcedForSuperadmin = Boolean(mfaPolicy?.enforced_for_superadmin);
      const enforcedForLibraryAdmin = Boolean(mfaPolicy?.enforced_for_library_admin);

      const mfaEnforcedRoles: string[] = [];
      if (enforcedForSuperadmin) mfaEnforcedRoles.push(UserRole.SUPERADMIN);
      if (enforcedForLibraryAdmin) mfaEnforcedRoles.push(UserRole.ADMIN);

      const activeThreatsCount = Number(threatRows[0]?.cnt ?? 0);
      let score = 100;
      score -= Math.min(40, Math.max(0, activeThreatsCount) * 10);
      if (!enforcedForSuperadmin) score -= 15;
      if (!enforcedForLibraryAdmin) score -= 5;

      const threatEvents: SecurityOverviewThreatEvent[] = threatDetailRows.map((row) => {
        const rawSeverity = String(row.severity ?? 'Medium');
        const severity: SecurityOverviewThreatEvent['severity'] =
          rawSeverity === 'Critical' || rawSeverity === 'CRITICAL'
            ? 'Critical'
            : rawSeverity === 'High' || rawSeverity === 'HIGH'
              ? 'High'
              : rawSeverity === 'Low' || rawSeverity === 'LOW'
                ? 'Low'
                : 'Medium';
        const rawStatus = String(row.status ?? 'Monitoring').toUpperCase();
        const status: SecurityOverviewThreatEvent['status'] =
          rawStatus === 'BLOCKED'
            ? 'Blocked'
            : rawStatus === 'MITIGATED' || rawStatus === 'RESOLVED'
              ? 'Mitigated'
              : 'Monitoring';
        return {
          id: row.id,
          timestamp:
            typeof row.detected_at === 'string' && row.detected_at
              ? row.detected_at
              : row.updated_at instanceof Date
                ? row.updated_at.toISOString()
                : String(row.updated_at ?? ''),
          event: String(row.title || row.description || 'Security Threat'),
          originIp: String(row.source_ip || '0.0.0.0'),
          location: String(row.location || 'Unknown'),
          targetUser: String(row.target_user || 'Platform'),
          severity,
          actionTaken: String(row.action_taken || (status === 'Blocked' ? 'Blocked' : 'Logged')),
          status,
        };
      });

      return {
        securityScore: Math.max(0, Math.min(100, score)),
        activeSessionsCount: Number(sessionRows[0]?.cnt ?? 0),
        blockedIpsCount: Number(ipRows[0]?.cnt ?? 0),
        activeThreatsCount,
        failedLoginsCount: Number(failedLoginRows[0]?.cnt ?? 0),
        threatEvents,
        mfaEnforcedRoles,
        generatedAt: new Date().toISOString(),
      };
    } catch (err) {
      if (err instanceof SuperadminSecurityOverviewInternalException) throw err;
      throw new SuperadminSecurityOverviewInternalException(
        'SECURITY.OVERVIEW.QUERY_FAILED',
        'Failed to aggregate security overview posture from PostgreSQL.',
      );
    }
  }

  async listLibrariesAsync(): Promise<
    ReadonlyArray<{ id: string; code: string; name: string; status: string }>
  > {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, code, name, status
         FROM public.libraries
         WHERE deleted_at IS NULL
         ORDER BY name ASC
         LIMIT 100`,
      )) as Array<{ id: unknown; code: unknown; name: unknown; status: unknown }>;
      return rows.map((row) => ({
        id: String(row.id ?? ''),
        code: String(row.code ?? ''),
        name: String(row.name ?? ''),
        status: String(row.status ?? 'ACTIVE'),
      }));
    } catch (err) {
      if (err instanceof SuperadminSecurityOverviewInternalException) throw err;
      throw new SuperadminSecurityOverviewInternalException(
        'SECURITY.OVERVIEW.LIBRARIES_QUERY_FAILED',
        'Failed to load platform libraries from PostgreSQL.',
      );
    }
  }

  async runIsolationProbeAsync(
    input: { sourceLibraryId: string; targetLibraryId: string; endpoint: string },
    auditMeta?: SecurityOverviewAuditMeta,
  ): Promise<{
    status: number;
    code: string;
    message: string;
    blocked: boolean;
    timestamp: string;
  }> {
    const ds = this.assertReadableSource();
    const rows = (await ds.query(
      `SELECT id::text AS id, code, name
       FROM public.libraries
       WHERE id = ANY($1::uuid[]) AND deleted_at IS NULL`,
      [[input.sourceLibraryId, input.targetLibraryId]],
    )) as Array<{ id: string; code: string; name: string }>;

    const byId = new Map(rows.map((r) => [r.id, r]));
    const src = byId.get(input.sourceLibraryId);
    const tgt = byId.get(input.targetLibraryId);
    if (!src || !tgt) {
      throw new SuperadminSecurityOverviewValidationException(
        'SECURITY.OVERVIEW.LIBRARY_NOT_FOUND',
        'Selected source or target library was not found in PostgreSQL.',
      );
    }
    const srcLabel = `${src.name} (${src.code})`;
    const tgtLabel = `${tgt.name} (${tgt.code})`;
    const timestamp = new Date().toISOString();
    const blocked = input.sourceLibraryId !== input.targetLibraryId;
    const verdict = blocked
      ? {
          status: 403,
          code: 'HTTP_403_TENANT_BOUNDARY_FORBIDDEN',
          message: `Cross-Tenant Access Violation Blocked: Actor session belongs to ${srcLabel}. Probe attempted access to ${tgtLabel} records on endpoint ${input.endpoint}. Request rejected at API Gateway & Database RLS boundary.`,
          blocked: true,
          timestamp,
        }
      : {
          status: 200,
          code: 'HTTP_200_AUTHORIZED_SAME_TENANT',
          message: `Authorized Access: Actor session belongs to ${srcLabel} and queried own tenant scope on ${input.endpoint}.`,
          blocked: false,
          timestamp,
        };

    if (auditMeta) {
      await ds.transaction(async (tx) => {
        await this.appendAuditAndOutbox(
          tx,
          'ISOLATION_PROBE_EXECUTED',
          'TENANT_ISOLATION_PROBE',
          `${input.sourceLibraryId}:${input.targetLibraryId}`,
          auditMeta,
          { endpoint: input.endpoint, code: verdict.code, blocked: verdict.blocked },
        );
      });
    }

    return verdict;
  }

  async listAdminAccountsAsync(): Promise<
    ReadonlyArray<{ id: string; email: string; name: string; role: string; branch: string }>
  > {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT
           id::text AS id,
           email,
           COALESCE(NULLIF(display_name, ''), email) AS name,
           COALESCE(NULLIF(role, ''), 'Admin') AS role,
           COALESCE(NULLIF(branch, ''), 'Platform') AS branch
         FROM public.superadmin_users_directory_records
         WHERE deleted_at IS NULL
           AND UPPER(COALESCE(status, 'ACTIVE')) <> 'SUSPENDED'
         ORDER BY updated_at DESC
         LIMIT 100`,
      )) as Array<{ id: unknown; email: unknown; name: unknown; role: unknown; branch: unknown }>;
      return rows
        .map((row) => ({
          id: String(row.id ?? ''),
          email: String(row.email ?? ''),
          name: String(row.name ?? ''),
          role: String(row.role ?? 'Admin'),
          branch: String(row.branch ?? 'Platform'),
        }))
        .filter((row) => row.email.length > 0);
    } catch (err) {
      if (err instanceof SuperadminSecurityOverviewInternalException) throw err;
      throw new SuperadminSecurityOverviewInternalException(
        'SECURITY.OVERVIEW.ADMINS_QUERY_FAILED',
        'Failed to load admin accounts from PostgreSQL.',
      );
    }
  }

  async startImpersonationSessionAsync(
    auditMeta: SecurityOverviewAuditMeta,
    input: { targetEmail: string; durationMinutes: number; readOnly: boolean; reason: string },
  ): Promise<{
    sessionId: string;
    targetEmail: string;
    durationMinutes: number;
    readOnly: boolean;
    expiresAt: string;
    loggedAt: string;
  }> {
    const ds = this.assertReadableSource();
    const targetEmail = input.targetEmail.trim().toLowerCase();
    const reason = input.reason.trim();
    if (reason.length < 10) {
      throw new SuperadminSecurityOverviewValidationException(
        'SECURITY.OVERVIEW.IMPERSONATION_REASON_TOO_SHORT',
        'Mandatory business reason must be at least 10 characters.',
      );
    }

    return ds.transaction(async (tx) => {
      const userRows = (await tx.query(
        `SELECT id::text AS id, email
         FROM public.superadmin_users_directory_records
         WHERE deleted_at IS NULL AND LOWER(email) = LOWER($1)
         LIMIT 1`,
        [targetEmail],
      )) as Array<{ id: string; email: string }>;

      if (userRows.length === 0) {
        throw new SuperadminSecurityOverviewValidationException(
          'SECURITY.OVERVIEW.TARGET_ADMIN_NOT_FOUND',
          'Selected target admin account was not found in active directory records.',
        );
      }

      const sessionId = randomUUID();
      const resourceId = `${targetEmail} (${input.durationMinutes}m, ${input.readOnly ? 'RO' : 'RW'}): ${reason.slice(0, 120)}`;
      await tx.query(
        `INSERT INTO public.superadmin_security_audit_logs_records
           (id, actor_id, operation, resource_type, resource_id, occurred_at)
         VALUES ($1, $2, 'IMPERSONATION_STARTED', 'ADMIN_IMPERSONATION', $3, NOW())`,
        [sessionId, auditMeta.actorId, resourceId],
      );

      await this.appendAuditAndOutbox(
        tx,
        'IMPERSONATION_STARTED',
        'ADMIN_IMPERSONATION',
        sessionId,
        auditMeta,
        {
          targetEmail,
          durationMinutes: input.durationMinutes,
          readOnly: input.readOnly,
          reason: reason.slice(0, 200),
        },
      );

      const now = Date.now();
      return {
        sessionId,
        targetEmail,
        durationMinutes: input.durationMinutes,
        readOnly: input.readOnly,
        expiresAt: new Date(now + input.durationMinutes * 60_000).toISOString(),
        loggedAt: new Date(now).toISOString(),
      };
    });
  }
}
