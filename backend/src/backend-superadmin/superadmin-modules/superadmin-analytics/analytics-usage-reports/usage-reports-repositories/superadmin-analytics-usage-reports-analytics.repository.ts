// RESPONSIBILITY: PostgreSQL analytics repository for usage KPIs, daily API trends, total counts, and paginated library usage rows (Rule 7, Rule 29, Rule 92).
// FLOW: SuperadminAnalyticsUsageReportsService -> SuperadminAnalyticsUsageReportsAnalyticsRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import {
  bytesToGigabytes,
  normalizeFilterSentinel,
  resolvePaginationBounds,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-domain/superadmin-analytics-usage-reports-calculations.domain.js';
import { SuperadminAnalyticsUsageReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-exceptions/superadmin-analytics-usage-reports-exceptions.js';
import {
  buildUsageQueryParams,
  resolveUsageSortClause,
  USAGE_FROM_JOINS,
  USAGE_WHERE_CLAUSE,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-mappers/superadmin-analytics-usage-reports-filter.mapper.js';
import {
  mapUsageItemRows,
  mapUsageKpis,
  mapUsageTrends,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-mappers/superadmin-analytics-usage-reports.mapper.js';

import type { DataSource } from 'typeorm';

import type {
  UsageAnalyticsAggregateResult,
  UsageItemRow,
  UsageKpiRow,
  UsageMetricsFilter,
  UsageMetricsRawResult,
  UsageTrendRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-types/superadmin-analytics-usage-reports-types.js';

/**
 * Analytics repository computing filtered usage KPIs, daily API trends, and paginated tenant rows.
 */
@Injectable()
export class SuperadminAnalyticsUsageReportsAnalyticsRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminAnalyticsUsageReportsInternalException(
        SUPERADMIN_ANALYTICS_USAGE_REPORTS_SAFE_MESSAGES.DB_UNAVAILABLE,
      );
    }
    return this.dataSource;
  }

  /**
   * @description Executes parameterized KPI, daily trend, total count, and paginated usage queries.
   */
  async getUsageAnalyticsAggregate(
    filter: UsageMetricsFilter,
    raw: UsageMetricsRawResult,
  ): Promise<UsageAnalyticsAggregateResult> {
    const ds = this.assertReady();
    const { page, limit, offset } = resolvePaginationBounds(filter.page, filter.limit);
    const { column: sortExpr, direction: sortDir } = resolveUsageSortClause(filter.sortBy, filter.sortOrder);
    const baseParams = buildUsageQueryParams(filter);
    const trendParams = [
      normalizeFilterSentinel(filter.libraryId) ?? null,
      filter.startDate ?? null,
      filter.endDate ?? null,
      SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.TREND_MAX_DAYS,
    ];

    try {
      const [kpiRows, trendRows, countRows, itemRows] = await Promise.all([
        ds.query(
          `SELECT
             COALESCE(SUM(COALESCE(br.branch_count, 0)) FILTER (WHERE UPPER(l.status) IN ('ACTIVE', 'TRIAL')), 0)::int AS active_branches,
             COALESCE(SUM(COALESCE(p.member_limit, 0)), 0)::int AS total_members_cap,
             COALESCE(SUM(COALESCE(p.staff_limit, 0)), 0)::int AS total_staff_cap,
             COALESCE(SUM(COALESCE(p.storage_limit_bytes, 0)), 0)::bigint::text AS storage_quota_bytes,
             COALESCE(SUM(COALESCE(p.sms_credits, 0)), 0)::int AS sms_cap,
             COALESCE(SUM(COALESCE(p.whatsapp_credits, 0)), 0)::int AS whatsapp_cap
           ${USAGE_FROM_JOINS}
           WHERE ${USAGE_WHERE_CLAUSE}`,
          baseParams,
        ) as Promise<UsageKpiRow[]>,

        ds.query(
          `SELECT
             TO_CHAR(DATE_TRUNC('day', al.occurred_at), 'YYYY-MM-DD') AS period,
             count(*)::int AS api_calls,
             count(*) FILTER (
               WHERE UPPER(al.operation) LIKE '%SMS%'
                  OR UPPER(al.operation) LIKE '%WHATSAPP%'
                  OR UPPER(al.operation) LIKE '%NOTIF%'
             )::int AS messaging_count
           FROM public.audit_logs al
           WHERE ($1::uuid IS NULL OR al.library_id = $1::uuid)
             AND ($2::timestamptz IS NULL OR al.occurred_at >= $2::timestamptz)
             AND ($3::timestamptz IS NULL OR al.occurred_at <= $3::timestamptz)
           GROUP BY DATE_TRUNC('day', al.occurred_at)
           ORDER BY DATE_TRUNC('day', al.occurred_at) ASC
           LIMIT $4::int`,
          trendParams,
        ) as Promise<UsageTrendRow[]>,

        ds.query(
          `SELECT count(*)::int AS total_count ${USAGE_FROM_JOINS} WHERE ${USAGE_WHERE_CLAUSE}`,
          baseParams,
        ) as Promise<Array<{ total_count?: number | string | null }>>,

        ds.query(
          `SELECT
             l.id::text AS id, l.code, l.name,
             COALESCE(br.primary_branch_name, NULLIF(BTRIM(l.city), ''), 'HQ') AS branch_name,
             l.owner_name, l.contact_email, l.status,
             COALESCE(p.name, 'Standard') AS plan_name,
             COALESCE(p.member_limit, 0)::int AS member_limit,
             COALESCE(p.staff_limit, 0)::int AS staff_limit,
             COALESCE(p.storage_limit_bytes, 0)::bigint::text AS storage_limit_bytes,
             COALESCE(p.sms_credits, 0)::int AS sms_credits,
             COALESCE(p.whatsapp_credits, 0)::int AS whatsapp_credits,
             COALESCE(inv.payment_status, 'PENDING') AS payment_status,
             COALESCE(act.api_calls, 0)::int AS api_calls,
             COALESCE(act.last_event_at, l.updated_at) AS last_active_at
           ${USAGE_FROM_JOINS}
           WHERE ${USAGE_WHERE_CLAUSE}
           ORDER BY ${sortExpr} ${sortDir}, l.id DESC
           LIMIT $10::int OFFSET $11::int`,
          [...baseParams, limit, offset],
        ) as Promise<UsageItemRow[]>,
      ]);

      const storageUsedGb = bytesToGigabytes(raw.databaseBytes, 3);
      return {
        kpis: mapUsageKpis(kpiRows[0], raw),
        usageTrends: mapUsageTrends(trendRows, storageUsedGb),
        items: mapUsageItemRows(itemRows),
        totalCount: Number(countRows[0]?.total_count ?? 0),
        page,
        limit,
      };
    } catch (error: unknown) {
      if (error instanceof SuperadminAnalyticsUsageReportsInternalException) throw error;
      throw new SuperadminAnalyticsUsageReportsInternalException(
        SUPERADMIN_ANALYTICS_USAGE_REPORTS_SAFE_MESSAGES.QUERY_FAILED,
      );
    }
  }
}
