// RESPONSIBILITY: Executes parameterized PostgreSQL lifecycle counts and paginated library reads for analytics-platform-reports (Rule 7).
// FLOW: SuperadminAnalyticsPlatformReportsService -> SuperadminAnalyticsPlatformReportsReadRepository -> PostgreSQL (libraries)

import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';
import { resolvePaginationBounds } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-domain/superadmin-analytics-platform-reports.domain.js';
import { SuperadminAnalyticsPlatformReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-exceptions/superadmin-analytics-platform-reports-exceptions.js';
import {
  PLATFORM_LIBRARIES_FROM_JOINS,
  buildPlatformLibraryFilterPredicate,
  resolvePlatformSortExpression,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-mappers/superadmin-analytics-platform-reports-filter.mapper.js';
import { mapPlatformLibraryItemRows } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-mappers/superadmin-analytics-platform-reports.mapper.js';

import type {
  CountSqlRow,
  LibraryLifecycleSqlRow,
  PlatformLibraryItemSqlRow,
  PlatformLibraryLifecycleCounts,
  PlatformLibraryLifecycleFilter,
  PlatformLibraryReportItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';
import type { DataSource } from 'typeorm';

/**
 * Parameterized PostgreSQL read repository for library lifecycle counts and paginated directory rows.
 * AI Notes: Write/audit operations live in WriteRepository; KPI/timeline/options live in AnalyticsRepository (Rule 7).
 */
@Injectable()
export class SuperadminAnalyticsPlatformReportsReadRepository {
  private readonly logger = new Logger(SuperadminAnalyticsPlatformReportsReadRepository.name);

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
   * @description Counts active, churned, and total non-deleted libraries with optional filters.
   */
  async getLibraryLifecycleCounts(filter: PlatformLibraryLifecycleFilter = {}): Promise<PlatformLibraryLifecycleCounts> {
    const ds = this.assertReady();
    try {
      const [libs] = (await ds.query(
        `SELECT count(*) FILTER (WHERE UPPER(status) IN ('ACTIVE', 'TRIAL'))::int AS active_cnt,
                count(*) FILTER (WHERE UPPER(status) IN ('SUSPENDED', 'ARCHIVED', 'CHURNED'))::int AS churned_cnt,
                count(*)::int AS total_cnt
         FROM public.libraries
         WHERE deleted_at IS NULL
           AND ($1::uuid IS NULL OR id = $1::uuid)
           AND ($2::timestamptz IS NULL OR created_at >= $2::timestamptz)
           AND ($3::timestamptz IS NULL OR created_at <= $3::timestamptz)`,
        [filter.libraryId ?? null, filter.startDate ?? null, filter.endDate ?? null],
      )) as LibraryLifecycleSqlRow[];

      return {
        activeCount: Number(libs?.active_cnt ?? 0),
        churnedCount: Number(libs?.churned_cnt ?? 0),
        totalCount: Number(libs?.total_cnt ?? 0),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsPlatformReportsInternalException) throw err;
      this.logger.error('Failed to aggregate platform library lifecycle counts.');
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.COUNTS_QUERY_FAILED,
      );
    }
  }

  /**
   * @description Fetches paginated library directory items and total matching count.
   */
  async getLibraryItemsAndCount(filter: PlatformLibraryLifecycleFilter = {}): Promise<{
    readonly items: PlatformLibraryReportItem[];
    readonly totalCount: number;
  }> {
    const ds = this.assertReady();
    const { limit, offset } = resolvePaginationBounds(filter.page, filter.limit);
    const sortExpr = resolvePlatformSortExpression(filter.sortBy);
    const sortDir = filter.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const { whereClause, params } = buildPlatformLibraryFilterPredicate(filter);

    try {
      const [totalCountRows, itemRows] = await Promise.all([
        ds.query(`SELECT count(*)::int AS total_count ${PLATFORM_LIBRARIES_FROM_JOINS} WHERE ${whereClause}`, params) as Promise<CountSqlRow[]>,
        ds.query(
          `SELECT l.id::text AS id, l.name, l.code, l.city, l.state, l.owner_name, l.contact_email,
                  COALESCE(p.name, 'Unassigned') AS plan_name, COALESCE(br.branch_count, 0) AS branch_count,
                  COALESCE(p.branch_limit, 1) AS branch_limit, l.status,
                  COALESCE(inv.payment_status, 'PENDING') AS payment_status, l.created_at, l.updated_at
           ${PLATFORM_LIBRARIES_FROM_JOINS}
           WHERE ${whereClause}
           ORDER BY ${sortExpr} ${sortDir}, l.id DESC
           LIMIT $10::int OFFSET $11::int`,
          [...params, limit, offset],
        ) as Promise<PlatformLibraryItemSqlRow[]>,
      ]);
      return {
        items: mapPlatformLibraryItemRows(itemRows),
        totalCount: Number(totalCountRows[0]?.total_count ?? 0),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsPlatformReportsInternalException) throw err;
      this.logger.error('Failed to load paginated platform library rows.');
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.OVERVIEW_QUERY_FAILED,
      );
    }
  }
}
