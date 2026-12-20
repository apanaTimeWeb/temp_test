// RESPONSIBILITY: PostgreSQL analytics repository for unified security KPIs, daily audit trends, and paginated event rows (Rule 7, Rule 29, Rule 92).
// FLOW: SuperadminAnalyticsSecurityReportsService -> SuperadminAnalyticsSecurityReportsAnalyticsRepository -> PostgreSQL (user_login_attempts, audit_logs, users, libraries, branches, subscriptions, plans, invoices)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import { resolvePaginationBounds } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-domain/superadmin-analytics-security-reports-calculations.domain.js';
import { SuperadminAnalyticsSecurityReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-exceptions/superadmin-analytics-security-reports-exceptions.js';
import {
  buildSecurityEventsQueryParams,
  resolveSecuritySortClause,
  SECURITY_EVENTS_UNION_CTE,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-mappers/superadmin-analytics-security-reports-filter.mapper.js';
import {
  mapSecurityEventRows,
  mapSecurityKpiRow,
  mapSecurityTrendRows,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-mappers/superadmin-analytics-security-reports.mapper.js';

import type { DataSource } from 'typeorm';

import type {
  SecurityAnalyticsAggregateResult,
  SecurityEventRow,
  SecurityKpiRow,
  SecurityPostureFilter,
  SecurityTrendRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-types/superadmin-analytics-security-reports-types.js';

interface CountRow {
  readonly total_count?: number | string | null;
}

/**
 * Parameterized PostgreSQL analytics repository for unified security reports.
 * Intent: Compute filtered KPI counts, daily authentication trends, total count, and paginated event records.
 * Edge Cases: Propagates DB errors safely; `locked_accounts` reflects current global locked users (`locked_at IS NOT NULL AND deleted_at IS NULL`).
 * Side Effects: Read-only SELECT queries.
 * AI Notes: Dynamic ORDER BY is strictly allowlisted through `resolveSecuritySortClause`.
 */
@Injectable()
export class SuperadminAnalyticsSecurityReportsAnalyticsRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminAnalyticsSecurityReportsInternalException(
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES.DB_UNAVAILABLE,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS.QUERY_FAILED,
      );
    }
    return this.dataSource;
  }

  /**
   * @description Executes unified security KPI, daily trend, total count, and paginated event queries.
   * @param filter - Normalized filter, pagination, and sort parameters.
   * @returns Promise resolving to SecurityAnalyticsAggregateResult.
   */
  async getSecurityAnalyticsAggregate(filter: SecurityPostureFilter = {}): Promise<SecurityAnalyticsAggregateResult> {
    const ds = this.assertReady();
    const { page, limit, offset } = resolvePaginationBounds(filter.page, filter.limit);
    const { column: sortExpr, direction: sortDir } = resolveSecuritySortClause(filter.sortBy, filter.sortOrder);
    const queryParams = buildSecurityEventsQueryParams(filter);
    const maxTrendDays = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS.TREND_MAX_DAYS;

    try {
      const [kpiRows, trendRows, countRows, itemRows] = await Promise.all([
        ds.query(
          `${SECURITY_EVENTS_UNION_CTE}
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
          `${SECURITY_EVENTS_UNION_CTE}
           SELECT
             TO_CHAR(DATE_TRUNC('day', occurred_at), 'YYYY-MM-DD') AS period,
             count(*) FILTER (WHERE event_type = 'LOGIN_SUCCESS')::int AS successful_logins,
             count(*) FILTER (WHERE event_type = 'LOGIN_FAILED')::int AS failed_logins,
             count(*) FILTER (WHERE event_type IN ('SUSPICIOUS_ACTIVITY', 'ACCOUNT_LOCKED'))::int AS threat_events
           FROM filtered_events
           GROUP BY DATE_TRUNC('day', occurred_at)
           ORDER BY DATE_TRUNC('day', occurred_at) ASC
           LIMIT $10::int`,
          [...queryParams, maxTrendDays],
        ) as Promise<SecurityTrendRow[]>,

        ds.query(
          `${SECURITY_EVENTS_UNION_CTE} SELECT count(*)::int AS total_count FROM filtered_events`,
          queryParams,
        ) as Promise<CountRow[]>,

        ds.query(
          `${SECURITY_EVENTS_UNION_CTE}
           SELECT id, occurred_at, ip_address, event_type, severity, admin_name, admin_email,
                  library_name, library_code, branch_name, plan_name, tenant_status, payment_status, location, details
           FROM filtered_events
           ORDER BY ${sortExpr} ${sortDir}, id DESC
           LIMIT $10::int OFFSET $11::int`,
          [...queryParams, limit, offset],
        ) as Promise<SecurityEventRow[]>,
      ]);

      return {
        kpis: mapSecurityKpiRow(kpiRows[0]),
        auditTrends: mapSecurityTrendRows(trendRows),
        items: mapSecurityEventRows(itemRows),
        totalCount: Number(countRows[0]?.total_count ?? 0),
        page,
        limit,
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsSecurityReportsInternalException) {
        throw err;
      }
      throw new SuperadminAnalyticsSecurityReportsInternalException(
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS.QUERY_FAILED,
      );
    }
  }
}
