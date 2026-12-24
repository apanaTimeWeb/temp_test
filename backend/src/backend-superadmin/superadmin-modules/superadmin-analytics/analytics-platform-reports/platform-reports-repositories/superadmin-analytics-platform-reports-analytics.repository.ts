// RESPONSIBILITY: Executes parameterized PostgreSQL KPI, growth timeline, status distribution, and filter-option queries (Rule 7).
// FLOW: SuperadminAnalyticsPlatformReportsService -> SuperadminAnalyticsPlatformReportsAnalyticsRepository -> PostgreSQL

import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ACCOUNT_STATUSES,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUSES,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';
import { computePlatformRetentionMetrics } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-domain/superadmin-analytics-platform-reports.domain.js';
import { SuperadminAnalyticsPlatformReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-exceptions/superadmin-analytics-platform-reports-exceptions.js';
import {
  PLATFORM_LIBRARIES_FROM_JOINS,
  buildPlatformLibraryFilterPredicate,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-mappers/superadmin-analytics-platform-reports-filter.mapper.js';
import {
  mapPlatformGrowthRows,
  mapPlatformStatusRows,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-mappers/superadmin-analytics-platform-reports.mapper.js';

import type {
  IdNameSqlRow,
  LibraryLifecycleSqlRow,
  NameSqlRow,
  PlatformAnalyticsBreakdown,
  PlatformFilterOptions,
  PlatformGrowthSqlRow,
  PlatformLibraryLifecycleFilter,
  PlatformStatusSqlRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';
import type { DataSource } from 'typeorm';

/**
 * Parameterized PostgreSQL analytics repository for platform KPIs, growth timeline, status breakdown, and dropdown options.
 */
@Injectable()
export class SuperadminAnalyticsPlatformReportsAnalyticsRepository {
  private readonly logger = new Logger(SuperadminAnalyticsPlatformReportsAnalyticsRepository.name);

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.DB_NOT_INITIALIZED,
      );
    }
    return this.dataSource;
  }

  /**
   * @description Aggregates lifecycle KPIs, monthly library/branch growth timeline, and status distribution.
   */
  async getKpiAndBreakdown(filter: PlatformLibraryLifecycleFilter = {}): Promise<PlatformAnalyticsBreakdown> {
    const ds = this.assertReady();
    const { whereClause, params } = buildPlatformLibraryFilterPredicate(filter);
    const priorCohort = filter.startDate
      ? buildPlatformLibraryFilterPredicate({ ...filter, startDate: undefined, endDate: filter.startDate, endExclusive: true })
      : null;

    try {
      const [countSummaryRows, growthRows, statusRows, priorRows] = await Promise.all([
        ds.query(
          `SELECT count(*) FILTER (WHERE UPPER(l.status) IN ('ACTIVE', 'TRIAL'))::int AS active_cnt,
                  count(*) FILTER (WHERE UPPER(l.status) IN ('SUSPENDED', 'ARCHIVED', 'CHURNED'))::int AS churned_cnt,
                  count(*)::int AS total_cnt,
                  count(*) FILTER (WHERE l.created_at >= COALESCE($3::timestamptz, NOW()) - INTERVAL '30 days')::int AS new_30d_cnt,
                  count(*) FILTER (WHERE l.created_at < COALESCE($3::timestamptz, NOW()) - INTERVAL '30 days')::int AS prior_30d_cnt,
                  COALESCE(SUM(COALESCE(br.branch_count, 0)), 0)::int AS total_branches
           ${PLATFORM_LIBRARIES_FROM_JOINS} WHERE ${whereClause}`,
          params,
        ) as Promise<LibraryLifecycleSqlRow[]>,
        ds.query(
          `SELECT TO_CHAR(DATE_TRUNC('month', l.created_at AT TIME ZONE 'UTC'), 'YYYY-MM') AS period,
                  count(*)::int AS new_libraries,
                  COALESCE(SUM(COALESCE(br.branch_count, 0)), 0)::int AS new_branches,
                  count(*) FILTER (WHERE UPPER(l.status) IN ('ACTIVE', 'TRIAL'))::int AS active_total
           ${PLATFORM_LIBRARIES_FROM_JOINS} WHERE ${whereClause}
           GROUP BY DATE_TRUNC('month', l.created_at AT TIME ZONE 'UTC') ORDER BY DATE_TRUNC('month', l.created_at AT TIME ZONE 'UTC') ASC`,
          params,
        ) as Promise<PlatformGrowthSqlRow[]>,
        ds.query(
          `SELECT CASE
                    WHEN UPPER(l.status) IN ('ACTIVE', 'TRIAL') THEN 'ACTIVE'
                    WHEN UPPER(l.status) = 'SUSPENDED' THEN 'SUSPENDED'
                    WHEN UPPER(l.status) IN ('CHURNED', 'ARCHIVED') THEN 'CHURNED'
                    ELSE 'INACTIVE'
                  END AS status_group,
                  count(*)::int AS cnt
           ${PLATFORM_LIBRARIES_FROM_JOINS} WHERE ${whereClause}
           GROUP BY 1`,
          params,
        ) as Promise<PlatformStatusSqlRow[]>,
        priorCohort
          ? (ds.query(
              `SELECT count(*)::int AS cnt ${PLATFORM_LIBRARIES_FROM_JOINS} WHERE ${priorCohort.whereClause}`,
              priorCohort.params,
            ) as Promise<Array<{ cnt?: number | string | null }>>)
          : Promise.resolve([]),
      ]);

      const summary = countSummaryRows[0] ?? {};
      const activeCount = Number(summary.active_cnt ?? 0);
      const churnedCount = Number(summary.churned_cnt ?? 0);
      const totalLibraries = Number(summary.total_cnt ?? 0);
      const newInPeriod = filter.startDate ? totalLibraries : Number(summary.new_30d_cnt ?? 0);
      const priorBaseline = filter.startDate ? Number(priorRows[0]?.cnt ?? 0) : Number(summary.prior_30d_cnt ?? 0);
      const metrics = computePlatformRetentionMetrics(activeCount, churnedCount, totalLibraries, newInPeriod, priorBaseline);

      return {
        counts: { activeCount, churnedCount, totalCount: totalLibraries },
        kpis: {
          totalLibraries,
          totalBranches: Number(summary.total_branches ?? 0),
          activeAccounts: activeCount,
          activeAccountsRate: metrics.activeAccountsRate,
          growthRate: metrics.growthRate,
          accountCreations: totalLibraries,
          accountCancellations: churnedCount,
          churnRate: metrics.churnRatePercent,
        },
        growthTimeline: mapPlatformGrowthRows(growthRows),
        statusDistribution: mapPlatformStatusRows(statusRows, totalLibraries),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsPlatformReportsInternalException) throw err;
      this.logger.error('Failed to load platform analytics KPI and breakdown.');
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.OVERVIEW_QUERY_FAILED,
      );
    }
  }

  /**
   * @description Loads bounded dropdown filter options for libraries, cities/branches, owners/admins, and plans.
   */
  async getFilterOptions(): Promise<PlatformFilterOptions> {
    const ds = this.assertReady();
    try {
      const [libOptRows, branchOptRows, adminOptRows, planOptRows] = await Promise.all([
        ds.query(`SELECT id::text AS id, name FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC LIMIT $1::int`, [
          SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.MAX_LIBRARY_OPTIONS,
        ]) as Promise<IdNameSqlRow[]>,
        ds.query(
          `SELECT DISTINCT NULLIF(BTRIM(city), '') AS id, NULLIF(BTRIM(city), '') AS name
           FROM public.libraries WHERE deleted_at IS NULL AND NULLIF(BTRIM(city), '') IS NOT NULL
           ORDER BY name ASC LIMIT $1::int`,
          [SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.MAX_BRANCH_OPTIONS],
        ) as Promise<IdNameSqlRow[]>,
        ds.query(
          `SELECT DISTINCT COALESCE(NULLIF(BTRIM(owner_name), ''), name) AS id, COALESCE(NULLIF(BTRIM(owner_name), ''), name) AS name
           FROM public.libraries WHERE deleted_at IS NULL AND NULLIF(BTRIM(COALESCE(owner_name, name)), '') IS NOT NULL
           ORDER BY name ASC LIMIT $1::int`,
          [SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.MAX_ADMIN_OPTIONS],
        ) as Promise<IdNameSqlRow[]>,
        ds.query(`SELECT name FROM public.superadmin_saas_plans WHERE deleted_at IS NULL ORDER BY name ASC LIMIT $1::int`, [
          SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.MAX_PLAN_OPTIONS,
        ]) as Promise<NameSqlRow[]>,
      ]);

      return {
        libraries: libOptRows.map((l) => ({ id: l.id, name: l.name })),
        branches: branchOptRows.map((b) => ({ id: b.id, name: b.name })),
        plans: planOptRows.map((p) => p.name),
        statuses: [...SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ACCOUNT_STATUSES],
        paymentStatuses: [...SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUSES],
        admins: adminOptRows.map((a) => ({ id: a.id, name: a.name })),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsPlatformReportsInternalException) throw err;
      this.logger.error('Failed to load platform analytics filter options.');
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.OVERVIEW_QUERY_FAILED,
      );
    }
  }
}
