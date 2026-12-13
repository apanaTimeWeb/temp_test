// RESPONSIBILITY: Executes PostgreSQL read queries for superadmin security analytics reports.
// FLOW: SuperadminAnalyticsSecurityReportsService -> SuperadminAnalyticsSecurityReportsReadRepository -> PostgreSQL (user_login_attempts, user_mfa_enrollments, users)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import { SuperadminAnalyticsSecurityReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-exceptions/superadmin-analytics-security-reports-exceptions.js';

import type { DataSource } from 'typeorm';

export interface SecurityPostureFilter {
  readonly libraryId?: string;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly status?: string;
  readonly searchQuery?: string;
  readonly page?: number;
  readonly limit?: number;
  readonly sortBy?: string;
  readonly sortOrder?: 'asc' | 'desc';
}

export interface SecurityPostureMetrics {
  readonly blockedAttempts24h: number;
  readonly mfaUsers: number;
  readonly totalUsers: number;
}

export interface SecurityOverviewAggregateResult {
  readonly posture: SecurityPostureMetrics;
  readonly kpis: {
    readonly totalLogins: number;
    readonly failedLogins: number;
    readonly lockedAccounts: number;
    readonly permissionChanges: number;
    readonly dataExports: number;
    readonly suspiciousActivities: number;
    readonly threatDistribution: Array<{
      readonly category: string;
      readonly count: number;
      readonly percentage: number;
    }>;
  };
  readonly auditTrends: Array<{
    readonly period: string;
    readonly successfulLogins: number;
    readonly failedLogins: number;
    readonly threatEvents: number;
  }>;
  readonly items: Array<{
    readonly id: string;
    readonly timestamp: string;
    readonly libraryCode: string;
    readonly libraryName: string;
    readonly branchName: string;
    readonly plan: string;
    readonly status: string;
    readonly paymentStatus: string;
    readonly adminName: string;
    readonly adminEmail: string;
    readonly eventType:
      | 'LOGIN_SUCCESS'
      | 'LOGIN_FAILED'
      | 'ACCOUNT_LOCKED'
      | 'PERMISSION_CHANGED'
      | 'DATA_EXPORTED'
      | 'SUSPICIOUS_ACTIVITY';
    readonly severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    readonly ipAddress: string;
    readonly location: string;
    readonly details: string;
  }>;
  readonly totalCount: number;
  readonly page: number;
  readonly limit: number;
  readonly filterOptions: {
    readonly libraries: Array<{ readonly id: string; readonly name: string }>;
    readonly branches: Array<{ readonly id: string; readonly name: string }>;
    readonly plans: string[];
    readonly statuses: string[];
    readonly paymentStatuses: string[];
    readonly admins: Array<{ readonly id: string; readonly name: string }>;
  };
}

interface AttemptsCountRow {
  readonly cnt?: number;
}

interface MfaStatsRow {
  readonly mfa_users?: number;
  readonly total_users?: number;
}

interface SecurityKpiRow {
  readonly total_logins?: number | string | null;
  readonly failed_logins?: number | string | null;
  readonly locked_accounts?: number | string | null;
  readonly permission_changes?: number | string | null;
  readonly data_exports?: number | string | null;
  readonly suspicious_activities?: number | string | null;
}

interface SecurityTrendRow {
  readonly period?: string | null;
  readonly successful_logins?: number | string | null;
  readonly failed_logins?: number | string | null;
  readonly threat_events?: number | string | null;
}

interface SecurityEventRow {
  readonly id: string;
  readonly occurred_at?: string | Date | null;
  readonly ip_address?: string | null;
  readonly event_type?: string | null;
  readonly severity?: string | null;
  readonly admin_name?: string | null;
  readonly admin_email?: string | null;
  readonly library_name?: string | null;
  readonly library_code?: string | null;
  readonly details?: string | null;
}

interface CountRow {
  readonly total_count?: number | string | null;
}

interface IdNameRow {
  readonly id: string;
  readonly name: string;
}

/**
 * Parameterized PostgreSQL read repository for superadmin security posture analytics.
 * Intent: Query failed login attempts, active MFA enrollments, audit security events, and trends from MASTER_DB.
 * Edge Cases: Propagates DB errors via SuperadminAnalyticsSecurityReportsInternalException; enforces `deleted_at IS NULL`.
 * Side Effects: Read-only SELECT queries.
 * AI Notes: Never returns ORM entities outside the repository layer (Rule 89).
 */
@Injectable()
export class SuperadminAnalyticsSecurityReportsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminAnalyticsSecurityReportsInternalException(
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.QUERY_FAILED,
        'Database connection is not initialized for security analytics.',
      );
    }
    return this.dataSource;
  }

  /**
   * @description Queries failed login attempts (24h default or custom window) and active MFA enrollment counts.
   * @param filter - Optional ISO-8601 startDate and endDate bounds.
   * @returns Promise resolving to blockedAttempts24h, mfaUsers, and totalUsers.
   * @throws SuperadminAnalyticsSecurityReportsInternalException if DataSource is uninitialized or PostgreSQL query fails.
   */
  async getSecurityPostureMetrics(filter: SecurityPostureFilter = {}): Promise<SecurityPostureMetrics> {
    const ds = this.assertReady();

    try {
      const [attempts] = (await ds.query(
        `SELECT count(*)::int AS cnt
         FROM public.user_login_attempts
         WHERE UPPER(status) = 'FAILED'
           AND (($1::timestamptz IS NULL AND $2::timestamptz IS NULL AND created_at >= NOW() - INTERVAL '24 hours')
                OR (($1::timestamptz IS NULL OR created_at >= $1::timestamptz)
                    AND ($2::timestamptz IS NULL OR created_at <= $2::timestamptz)
                    AND ($1::timestamptz IS NOT NULL OR $2::timestamptz IS NOT NULL)))`,
        [filter.startDate ?? null, filter.endDate ?? null],
      )) as AttemptsCountRow[];

      const [mfa] = (await ds.query(
        `SELECT (SELECT count(DISTINCT user_id)::int FROM public.user_mfa_enrollments WHERE status = 'ACTIVE' AND deleted_at IS NULL) AS mfa_users,
                (SELECT count(*)::int FROM public.users WHERE deleted_at IS NULL) AS total_users`,
      )) as MfaStatsRow[];

      return {
        blockedAttempts24h: Number(attempts?.cnt ?? 0),
        mfaUsers: Number(mfa?.mfa_users ?? 0),
        totalUsers: Number(mfa?.total_users ?? 0),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsSecurityReportsInternalException) {
        throw err;
      }
      throw new SuperadminAnalyticsSecurityReportsInternalException(
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.QUERY_FAILED,
        'Failed to aggregate security posture metrics from PostgreSQL.',
      );
    }
  }

  /**
   * @description Fetches complete security KPIs, audit trends, threat distribution, filter options, and paginated security events.
   */
  async getSecurityOverviewData(filter: SecurityPostureFilter = {}): Promise<SecurityOverviewAggregateResult> {
    const ds = this.assertReady();
    const page = Math.max(1, Number(filter.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(filter.limit ?? 10)));
    const offset = (page - 1) * limit;
    const sortDir = filter.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const searchPattern = filter.searchQuery?.trim() ? `%${filter.searchQuery.trim()}%` : null;

    const eventsUnionCte = `
      WITH unified_events AS (
        SELECT
          ula.id::text AS id,
          ula.occurred_at AS occurred_at,
          COALESCE(ula.ip_address::text, '0.0.0.0') AS ip_address,
          CASE
            WHEN UPPER(ula.status) = 'SUCCESS' THEN 'LOGIN_SUCCESS'
            WHEN UPPER(ula.status) = 'LOCKED' THEN 'ACCOUNT_LOCKED'
            ELSE 'LOGIN_FAILED'
          END AS event_type,
          CASE
            WHEN UPPER(ula.status) = 'LOCKED' THEN 'HIGH'
            WHEN UPPER(ula.status) = 'FAILED' THEN 'MEDIUM'
            ELSE 'LOW'
          END AS severity,
          COALESCE(u.display_name, u.username, 'Unknown User') AS admin_name,
          COALESCE(u.email, '') AS admin_email,
          NULL::uuid AS library_id,
          'Platform Core' AS library_name,
          'CORE' AS library_code,
          COALESCE(ula.failure_reason, ula.browser || ' / ' || ula.device, 'Authentication event') AS details
        FROM public.user_login_attempts ula
        LEFT JOIN public.users u ON u.id = ula.user_id AND u.deleted_at IS NULL
        WHERE ($1::timestamptz IS NULL OR ula.occurred_at >= $1::timestamptz)
          AND ($2::timestamptz IS NULL OR ula.occurred_at <= $2::timestamptz)
        UNION ALL
        SELECT
          al.id::text AS id,
          al.occurred_at AS occurred_at,
          COALESCE(al.ip_address::text, '0.0.0.0') AS ip_address,
          CASE
            WHEN UPPER(al.operation) LIKE '%EXPORT%' THEN 'DATA_EXPORTED'
            WHEN UPPER(al.operation) LIKE '%ROLE%' OR UPPER(al.operation) LIKE '%PERMISSION%' THEN 'PERMISSION_CHANGED'
            WHEN UPPER(al.operation) LIKE '%LOCK%' THEN 'ACCOUNT_LOCKED'
            WHEN UPPER(al.outcome) = 'DENIED' OR UPPER(al.outcome) = 'FAILED' THEN 'SUSPICIOUS_ACTIVITY'
            ELSE 'PERMISSION_CHANGED'
          END AS event_type,
          CASE
            WHEN UPPER(al.outcome) = 'DENIED' THEN 'CRITICAL'
            WHEN UPPER(al.outcome) = 'FAILED' THEN 'HIGH'
            ELSE 'MEDIUM'
          END AS severity,
          COALESCE(u2.display_name, al.actor_role, 'Superadmin') AS admin_name,
          COALESCE(u2.email, '') AS admin_email,
          al.library_id AS library_id,
          COALESCE(l.name, 'Platform Core') AS library_name,
          COALESCE(l.code, 'CORE') AS library_code,
          COALESCE(al.reason, al.detail, al.operation) AS details
        FROM public.audit_logs al
        LEFT JOIN public.users u2 ON u2.id = al.actor_id AND u2.deleted_at IS NULL
        LEFT JOIN public.libraries l ON l.id = al.library_id AND l.deleted_at IS NULL
        WHERE ($1::timestamptz IS NULL OR al.occurred_at >= $1::timestamptz)
          AND ($2::timestamptz IS NULL OR al.occurred_at <= $2::timestamptz)
      ),
      filtered_events AS (
        SELECT * FROM unified_events
        WHERE ($3::uuid IS NULL OR library_id = $3::uuid)
          AND ($4::text IS NULL OR UPPER(severity) = UPPER($4::text) OR UPPER(event_type) = UPPER($4::text))
          AND (
            $5::text IS NULL
            OR ip_address ILIKE $5::text
            OR admin_name ILIKE $5::text
            OR admin_email ILIKE $5::text
            OR details ILIKE $5::text
            OR event_type ILIKE $5::text
          )
      )
    `;

    const queryParams = [
      filter.startDate ?? null,
      filter.endDate ?? null,
      filter.libraryId ?? null,
      filter.status ?? null,
      searchPattern,
    ];

    const sortExpr =
      filter.sortBy === 'severity'
        ? 'severity'
        : filter.sortBy === 'eventType'
          ? 'event_type'
          : filter.sortBy === 'ipAddress'
            ? 'ip_address'
            : 'occurred_at';

    try {
      const [posture, kpiRows, trendRows, countRows, itemRows, libRows] = await Promise.all([
        this.getSecurityPostureMetrics(filter),

        ds.query(
          `${eventsUnionCte}
           SELECT
             count(*) FILTER (WHERE event_type = 'LOGIN_SUCCESS')::int AS total_logins,
             count(*) FILTER (WHERE event_type = 'LOGIN_FAILED')::int AS failed_logins,
             (SELECT count(*)::int FROM public.users WHERE locked_at IS NOT NULL AND deleted_at IS NULL) AS locked_accounts,
             count(*) FILTER (WHERE event_type = 'PERMISSION_CHANGED')::int AS permission_changes,
             count(*) FILTER (WHERE event_type = 'DATA_EXPORTED')::int AS data_exports,
             count(*) FILTER (WHERE event_type = 'SUSPICIOUS_ACTIVITY')::int AS suspicious_activities
           FROM filtered_events`,
          queryParams,
        ) as Promise<SecurityKpiRow[]>,

        ds.query(
          `${eventsUnionCte}
           SELECT
             TO_CHAR(DATE_TRUNC('day', occurred_at), 'YYYY-MM-DD') AS period,
             count(*) FILTER (WHERE event_type = 'LOGIN_SUCCESS')::int AS successful_logins,
             count(*) FILTER (WHERE event_type = 'LOGIN_FAILED')::int AS failed_logins,
             count(*) FILTER (WHERE event_type IN ('SUSPICIOUS_ACTIVITY', 'ACCOUNT_LOCKED'))::int AS threat_events
           FROM filtered_events
           GROUP BY DATE_TRUNC('day', occurred_at)
           ORDER BY DATE_TRUNC('day', occurred_at) ASC
           LIMIT 30`,
          queryParams,
        ) as Promise<SecurityTrendRow[]>,

        ds.query(`${eventsUnionCte} SELECT count(*)::int AS total_count FROM filtered_events`, queryParams) as Promise<CountRow[]>,

        ds.query(
          `${eventsUnionCte}
           SELECT id, occurred_at, ip_address, event_type, severity, admin_name, admin_email, library_name, library_code, details
           FROM filtered_events
           ORDER BY ${sortExpr} ${sortDir}, id DESC
           LIMIT $6::int OFFSET $7::int`,
          [...queryParams, limit, offset],
        ) as Promise<SecurityEventRow[]>,

        ds.query(
          `SELECT id::text AS id, name FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC LIMIT 200`,
        ) as Promise<IdNameRow[]>,
      ]);

      const k = kpiRows[0] ?? {};
      const totalLogins = Number(k.total_logins ?? 0);
      const failedLogins = Number(k.failed_logins ?? 0);
      const lockedAccounts = Number(k.locked_accounts ?? 0);
      const permissionChanges = Number(k.permission_changes ?? 0);
      const dataExports = Number(k.data_exports ?? 0);
      const suspiciousActivities = Number(k.suspicious_activities ?? 0);

      const distRaw = [
        { category: 'Failed Logins', count: failedLogins },
        { category: 'Suspicious Activity', count: suspiciousActivities },
        { category: 'Permission Changes', count: permissionChanges },
        { category: 'Data Exports', count: dataExports },
      ];
      const distTotal = distRaw.reduce((acc, x) => acc + x.count, 0);

      const validEventTypes = new Set([
        'LOGIN_SUCCESS',
        'LOGIN_FAILED',
        'ACCOUNT_LOCKED',
        'PERMISSION_CHANGED',
        'DATA_EXPORTED',
        'SUSPICIOUS_ACTIVITY',
      ]);
      const validSeverities = new Set(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

      return {
        posture,
        kpis: {
          totalLogins,
          failedLogins,
          lockedAccounts,
          permissionChanges,
          dataExports,
          suspiciousActivities,
          threatDistribution: distRaw.map((d) => ({
            category: d.category,
            count: d.count,
            percentage: distTotal > 0 ? Math.round((d.count / distTotal) * 1000) / 10 : 0,
          })),
        },
        auditTrends: trendRows.map((t) => ({
          period: String(t.period ?? ''),
          successfulLogins: Number(t.successful_logins ?? 0),
          failedLogins: Number(t.failed_logins ?? 0),
          threatEvents: Number(t.threat_events ?? 0),
        })),
        items: itemRows.map((r) => {
          const ev = String(r.event_type ?? 'LOGIN_FAILED');
          const sev = String(r.severity ?? 'LOW');
          return {
            id: r.id,
            timestamp: r.occurred_at ? new Date(r.occurred_at).toISOString() : new Date().toISOString(),
            libraryCode: r.library_code ?? 'CORE',
            libraryName: r.library_name ?? 'Platform Core',
            branchName: 'HQ',
            plan: 'Platform',
            status: 'ACTIVE',
            paymentStatus: 'PAID',
            adminName: r.admin_name ?? 'Superadmin',
            adminEmail: r.admin_email ?? '',
            eventType: (validEventTypes.has(ev) ? ev : 'LOGIN_FAILED') as SecurityOverviewAggregateResult['items'][number]['eventType'],
            severity: (validSeverities.has(sev) ? sev : 'LOW') as SecurityOverviewAggregateResult['items'][number]['severity'],
            ipAddress: r.ip_address ?? '0.0.0.0',
            location: 'Platform Network',
            details: r.details ?? '',
          };
        }),
        totalCount: Number(countRows[0]?.total_count ?? 0),
        page,
        limit,
        filterOptions: {
          libraries: libRows.map((l) => ({ id: l.id, name: l.name })),
          branches: [],
          plans: [],
          statuses: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
          paymentStatuses: [],
          admins: [],
        },
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsSecurityReportsInternalException) {
        throw err;
      }
      throw new SuperadminAnalyticsSecurityReportsInternalException(
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.QUERY_FAILED,
        'Failed to load security analytics overview from PostgreSQL.',
      );
    }
  }
}
