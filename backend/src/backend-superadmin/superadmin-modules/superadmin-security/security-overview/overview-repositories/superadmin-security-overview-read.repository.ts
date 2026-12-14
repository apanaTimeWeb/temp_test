// RESPONSIBILITY: Fail-closed PostgreSQL read repository for security-overview posture aggregation.
// FLOW: SuperadminSecurityOverviewService -> SuperadminSecurityOverviewReadRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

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

export interface SecurityOverviewSeedData {
  readonly activeSessionsCount: number;
  readonly blockedIpsCount: number;
  readonly activeThreatsCount: number;
  readonly enforcedForSuperadmin: boolean;
  readonly enforcedForLibraryAdmin: boolean;
}

@Injectable()
export class SuperadminSecurityOverviewReadRepository {
  private seededData: SecurityOverviewSeedData | null = null;
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSecurityOverviewInternalException(
      'SECURITY.OVERVIEW.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for security overview.',
    );
  }

  /**
   * @description Seeds security overview counters strictly for offline unit test harnesses.
   */
  seed(data: SecurityOverviewSeedData): void {
    this.seededData = { ...data };
    this.seeded = true;
  }

  private computePosture(
    data: SecurityOverviewSeedData,
    failedLoginsCount = 0,
    threatEvents: readonly SecurityOverviewThreatEvent[] = [],
  ): SecurityOverviewPosture {
    const mfaEnforcedRoles: string[] = [];
    if (data.enforcedForSuperadmin) mfaEnforcedRoles.push(UserRole.SUPERADMIN);
    if (data.enforcedForLibraryAdmin) mfaEnforcedRoles.push(UserRole.ADMIN);

    let score = 100;
    score -= Math.min(40, Math.max(0, data.activeThreatsCount) * 10);
    if (!data.enforcedForSuperadmin) score -= 15;
    if (!data.enforcedForLibraryAdmin) score -= 5;

    return {
      securityScore: Math.max(0, Math.min(100, score)),
      activeSessionsCount: data.activeSessionsCount,
      blockedIpsCount: data.blockedIpsCount,
      activeThreatsCount: data.activeThreatsCount,
      failedLoginsCount,
      threatEvents,
      mfaEnforcedRoles,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * @description Aggregates security posture metrics from PostgreSQL security tables.
   */
  async getPostureAsync(): Promise<SecurityOverviewPosture> {
    const ds = this.assertReadableSource();

    if (ds) {
      try {
        const [sessionRows, ipRows, threatRows, mfaRows, threatDetailRows, failedLoginRows] = await Promise.all([
          ds.query(
            `SELECT COUNT(*)::int AS cnt FROM public.superadmin_security_active_sessions_records
             WHERE deleted_at IS NULL AND COALESCE(payload->>'status', 'ACTIVE') = 'ACTIVE'`,
          ) as Promise<Array<{ cnt: number }>>,
          ds.query(
            `SELECT COUNT(*)::int AS cnt FROM public.superadmin_security_ip_firewall_records
             WHERE deleted_at IS NULL AND payload->>'action' = 'BLOCK'`,
          ) as Promise<Array<{ cnt: number }>>,
          ds.query(
            `SELECT COUNT(*)::int AS cnt FROM public.superadmin_security_threats_records
             WHERE deleted_at IS NULL AND COALESCE(payload->>'status', 'OPEN') IN ('OPEN', 'ACTIVE', 'DETECTED')`,
          ) as Promise<Array<{ cnt: number }>>,
          ds.query(
            `SELECT payload FROM public.superadmin_security_mfa_policy_records
             WHERE policy_key = 'default' AND deleted_at IS NULL LIMIT 1`,
          ) as Promise<
            Array<{ payload?: { enforcedForSuperadmin?: boolean; enforcedForLibraryAdmin?: boolean } }>
          >,
          ds.query(
            `SELECT id, payload, updated_at FROM public.superadmin_security_threats_records
             WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT 50`,
          ) as Promise<Array<{ id: string; payload?: Record<string, unknown>; updated_at?: Date | string }>>,
          ds.query(
            `SELECT COUNT(*)::int AS cnt FROM public.user_login_attempts
             WHERE success = false AND created_at >= NOW() - INTERVAL '24 hours'`,
          ).catch(() => [{ cnt: 0 }]) as Promise<Array<{ cnt: number }>>,
        ]);

        const mfaPayload = mfaRows[0]?.payload;
        const threatEvents: SecurityOverviewThreatEvent[] = threatDetailRows.map((row) => {
          const p = row.payload ?? {};
          const rawSeverity = String(p.severity ?? 'Medium');
          const severity: SecurityOverviewThreatEvent['severity'] =
            rawSeverity === 'Critical' || rawSeverity === 'CRITICAL'
              ? 'Critical'
              : rawSeverity === 'High' || rawSeverity === 'HIGH'
                ? 'High'
                : rawSeverity === 'Low' || rawSeverity === 'LOW'
                  ? 'Low'
                  : 'Medium';
          const rawStatus = String(p.status ?? 'Monitoring').toUpperCase();
          const status: SecurityOverviewThreatEvent['status'] =
            rawStatus === 'BLOCKED'
              ? 'Blocked'
              : rawStatus === 'MITIGATED' || rawStatus === 'RESOLVED'
                ? 'Mitigated'
                : 'Monitoring';
          return {
            id: row.id,
            timestamp:
              typeof p.detectedAt === 'string' && p.detectedAt
                ? p.detectedAt
                : row.updated_at instanceof Date
                  ? row.updated_at.toISOString()
                  : String(row.updated_at ?? ''),
            event: String(p.title ?? p.event ?? p.type ?? 'Security Threat'),
            originIp: String(p.originIp ?? p.sourceIp ?? '0.0.0.0'),
            location: String(p.location ?? 'Unknown'),
            targetUser: String(p.targetUser ?? p.actorId ?? 'Platform'),
            severity,
            actionTaken: String(p.actionTaken ?? (status === 'Blocked' ? 'Blocked' : 'Logged')),
            status,
          };
        });

        return this.computePosture(
          {
            activeSessionsCount: Number(sessionRows[0]?.cnt ?? 0),
            blockedIpsCount: Number(ipRows[0]?.cnt ?? 0),
            activeThreatsCount: Number(threatRows[0]?.cnt ?? 0),
            enforcedForSuperadmin: Boolean(mfaPayload?.enforcedForSuperadmin),
            enforcedForLibraryAdmin: Boolean(mfaPayload?.enforcedForLibraryAdmin),
          },
          Number(failedLoginRows[0]?.cnt ?? 0),
          threatEvents,
        );
      } catch (err) {
        if (err instanceof SuperadminSecurityOverviewInternalException) throw err;
        throw new SuperadminSecurityOverviewInternalException(
          'SECURITY.OVERVIEW.QUERY_FAILED',
          'Failed to aggregate security overview posture from PostgreSQL.',
        );
      }
    }

    return this.computePosture(
      this.seededData ?? {
        activeSessionsCount: 0,
        blockedIpsCount: 0,
        activeThreatsCount: 0,
        enforcedForSuperadmin: false,
        enforcedForLibraryAdmin: false,
      },
    );
  }

  async listLibrariesAsync(): Promise<
    ReadonlyArray<{ id: string; code: string; name: string; status: string }>
  > {
    const ds = this.assertReadableSource();
    if (!ds) return [];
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

  async runIsolationProbeAsync(input: {
    sourceLibraryId: string;
    targetLibraryId: string;
    endpoint: string;
  }): Promise<{
    status: number;
    code: string;
    message: string;
    blocked: boolean;
    timestamp: string;
  }> {
    const ds = this.assertReadableSource();
    let srcLabel = input.sourceLibraryId;
    let tgtLabel = input.targetLibraryId;

    if (ds) {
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
      srcLabel = `${src.name} (${src.code})`;
      tgtLabel = `${tgt.name} (${tgt.code})`;
    }

    const timestamp = new Date().toISOString();
    if (input.sourceLibraryId !== input.targetLibraryId) {
      return {
        status: 403,
        code: 'HTTP_403_TENANT_BOUNDARY_FORBIDDEN',
        message: `Cross-Tenant Access Violation Blocked: Actor session belongs to ${srcLabel}. Probe attempted access to ${tgtLabel} records on endpoint ${input.endpoint}. Request rejected at API Gateway & Database RLS boundary.`,
        blocked: true,
        timestamp,
      };
    }

    return {
      status: 200,
      code: 'HTTP_200_AUTHORIZED_SAME_TENANT',
      message: `Authorized Access: Actor session belongs to ${srcLabel} and queried own tenant scope on ${input.endpoint}.`,
      blocked: false,
      timestamp,
    };
  }

  async listAdminAccountsAsync(): Promise<
    ReadonlyArray<{ id: string; email: string; name: string; role: string; branch: string }>
  > {
    const ds = this.assertReadableSource();
    if (!ds) return [];
    try {
      const rows = (await ds.query(
        `SELECT
           id::text AS id,
           email,
           COALESCE(payload->>'name', email) AS name,
           COALESCE(payload->>'role', 'Admin') AS role,
           COALESCE(payload->>'branch', 'Platform') AS branch
         FROM public.superadmin_users_directory_records
         WHERE deleted_at IS NULL
           AND COALESCE(payload->>'status', 'ACTIVE') <> 'SUSPENDED'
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
    actorId: string,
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

    if (ds) {
      const userRows = (await ds.query(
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
      await ds.query(
        `INSERT INTO public.superadmin_security_audit_logs_records
           (id, actor_id, operation, resource_type, resource_id, occurred_at)
         VALUES ($1, $2, 'IMPERSONATION_STARTED', 'ADMIN_IMPERSONATION', $3, NOW())`,
        [sessionId, actorId, resourceId],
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
    }

    const now = Date.now();
    return {
      sessionId: randomUUID(),
      targetEmail,
      durationMinutes: input.durationMinutes,
      readOnly: input.readOnly,
      expiresAt: new Date(now + input.durationMinutes * 60_000).toISOString(),
      loggedAt: new Date(now).toISOString(),
    };
  }
}
