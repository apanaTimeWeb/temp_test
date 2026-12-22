// RESPONSIBILITY: PostgreSQL read repository for usage raw metrics (audit_logs count, pg_database_size) and filter dropdown lookups (Rule 7, Rule 29, Rule 89).
// FLOW: SuperadminAnalyticsUsageReportsService -> SuperadminAnalyticsUsageReportsReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_PAYMENT_STATUSES,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_SAFE_MESSAGES,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_STATUSES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import { normalizeFilterSentinel } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-domain/superadmin-analytics-usage-reports-calculations.domain.js';
import { SuperadminAnalyticsUsageReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-exceptions/superadmin-analytics-usage-reports-exceptions.js';

import type { DataSource } from 'typeorm';

import type {
  UsageFilterOptionItem,
  UsageMetricsFilter,
  UsageMetricsRawResult,
  UsageReportFilterOptions,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-types/superadmin-analytics-usage-reports-types.js';

/**
 * Read repository for usage analytics raw counters and active filter dropdowns.
 */
@Injectable()
export class SuperadminAnalyticsUsageReportsReadRepository {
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
   * @description Queries append-only `public.audit_logs` event volume and current database size in bytes.
   */
  async getUsageMetrics(filter?: UsageMetricsFilter): Promise<UsageMetricsRawResult> {
    const ds = this.assertReady();
    const params: string[] = [];
    const conditions: string[] = [];

    if (filter?.startDate) {
      params.push(filter.startDate);
      conditions.push(`occurred_at >= $${params.length}::timestamptz`);
    }
    if (filter?.endDate) {
      params.push(filter.endDate);
      conditions.push(`occurred_at <= $${params.length}::timestamptz`);
    }
    const libId = normalizeFilterSentinel(filter?.libraryId);
    if (libId) {
      params.push(libId);
      conditions.push(`library_id = $${params.length}::uuid`);
    }

    const whereClause =
      conditions.length > 0
        ? `WHERE ${conditions.join(' AND ')}`
        : `WHERE occurred_at >= NOW() - INTERVAL '30 days'`;

    try {
      const [audit] = (await ds.query(
        `SELECT count(*)::int AS cnt FROM public.audit_logs ${whereClause}`,
        params,
      )) as Array<{ cnt?: number | string | null }>;

      const [dbSize] = (await ds.query(
        `SELECT pg_database_size(current_database())::bigint AS bytes`,
      )) as Array<{ bytes?: string | number | null }>;

      return {
        totalApiCalls30d: Number(audit?.cnt ?? 0),
        databaseBytes: Number(dbSize?.bytes ?? 0),
      };
    } catch (error: unknown) {
      if (error instanceof SuperadminAnalyticsUsageReportsInternalException) throw error;
      throw new SuperadminAnalyticsUsageReportsInternalException(
        SUPERADMIN_ANALYTICS_USAGE_REPORTS_SAFE_MESSAGES.QUERY_FAILED,
      );
    }
  }

  /**
   * @description Loads bounded, soft-delete-safe filter dropdown options from master tables.
   */
  async getFilterOptions(): Promise<UsageReportFilterOptions> {
    const ds = this.assertReady();
    const maxOpts = SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.FILTER_MAX_OPTIONS;
    const maxPlans = SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.PLAN_FILTER_MAX_OPTIONS;

    try {
      const [libOptRows, branchOptRows, adminOptRows, planOptRows] = await Promise.all([
        ds.query(
          `SELECT id::text AS id, name FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC LIMIT $1::int`,
          [maxOpts],
        ) as Promise<UsageFilterOptionItem[]>,
        ds.query(
          `SELECT id::text AS id, name FROM public.branches WHERE deleted_at IS NULL ORDER BY name ASC LIMIT $1::int`,
          [maxOpts],
        ) as Promise<UsageFilterOptionItem[]>,
        ds.query(
          `SELECT DISTINCT COALESCE(NULLIF(BTRIM(owner_name), ''), name) AS id,
                  COALESCE(NULLIF(BTRIM(owner_name), ''), name) AS name
           FROM public.libraries
           WHERE deleted_at IS NULL AND NULLIF(BTRIM(COALESCE(owner_name, name)), '') IS NOT NULL
           ORDER BY name ASC LIMIT $1::int`,
          [maxOpts],
        ) as Promise<UsageFilterOptionItem[]>,
        ds.query(
          `SELECT name FROM public.superadmin_saas_plans WHERE deleted_at IS NULL ORDER BY name ASC LIMIT $1::int`,
          [maxPlans],
        ) as Promise<Array<{ name: string }>>,
      ]);

      return {
        libraries: libOptRows.map((l) => ({ id: l.id, name: l.name })),
        branches: branchOptRows.map((b) => ({ id: b.id, name: b.name })),
        plans: planOptRows.map((p) => p.name),
        statuses: [...SUPERADMIN_ANALYTICS_USAGE_REPORTS_STATUSES],
        paymentStatuses: [...SUPERADMIN_ANALYTICS_USAGE_REPORTS_PAYMENT_STATUSES],
        admins: adminOptRows.map((a) => ({ id: a.id, name: a.name })),
      };
    } catch (error: unknown) {
      if (error instanceof SuperadminAnalyticsUsageReportsInternalException) throw error;
      throw new SuperadminAnalyticsUsageReportsInternalException(
        SUPERADMIN_ANALYTICS_USAGE_REPORTS_SAFE_MESSAGES.QUERY_FAILED,
      );
    }
  }
}
