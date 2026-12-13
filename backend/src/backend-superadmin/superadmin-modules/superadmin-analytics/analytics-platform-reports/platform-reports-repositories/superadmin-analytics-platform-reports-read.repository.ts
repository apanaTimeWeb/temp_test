// RESPONSIBILITY: Executes PostgreSQL read queries for superadmin platform analytics reports.
// FLOW: SuperadminAnalyticsPlatformReportsService -> SuperadminAnalyticsPlatformReportsReadRepository -> PostgreSQL (libraries)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';
import { SuperadminAnalyticsPlatformReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-exceptions/superadmin-analytics-platform-reports-exceptions.js';

import type { DataSource } from 'typeorm';

export interface PlatformLibraryLifecycleFilter {
  readonly libraryId?: string;
  readonly startDate?: string;
  readonly endDate?: string;
}

export interface PlatformLibraryLifecycleCounts {
  readonly activeCount: number;
  readonly churnedCount: number;
  readonly totalCount: number;
}

interface LibraryLifecycleRow {
  readonly active_cnt?: number;
  readonly churned_cnt?: number;
  readonly total_cnt?: number;
}

/**
 * Parameterized PostgreSQL read repository for superadmin platform lifecycle analytics.
 * Intent: Aggregate active, churned, and total non-deleted libraries from `public.libraries`.
 * Edge Cases: Propagates DB errors via SuperadminAnalyticsPlatformReportsInternalException; never conceals SQL failures.
 * Side Effects: Read-only SELECT aggregation.
 * AI Notes: Never returns ORM entities outside the repository layer (Rule 89).
 */
@Injectable()
export class SuperadminAnalyticsPlatformReportsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Counts active, churned, and total non-deleted libraries with optional filters.
   * @param filter - Optional libraryId UUID and ISO-8601 date range bounds.
   * @returns Promise resolving to activeCount, churnedCount, and totalCount.
   * @throws SuperadminAnalyticsPlatformReportsInternalException if DataSource is uninitialized or PostgreSQL query fails.
   */
  async getLibraryLifecycleCounts(
    filter: PlatformLibraryLifecycleFilter = {},
  ): Promise<PlatformLibraryLifecycleCounts> {
    if (!this.dataSource) {
      return { activeCount: 0, churnedCount: 0, totalCount: 0 };
    }
    if (!this.dataSource.isInitialized) {
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
        'Database connection is not initialized for platform analytics.',
      );
    }

    try {
      const [libs] = (await this.dataSource.query(
        `SELECT count(*) FILTER (WHERE UPPER(status) = 'ACTIVE')::int AS active_cnt,
                count(*) FILTER (WHERE UPPER(status) IN ('SUSPENDED', 'ARCHIVED', 'CHURNED'))::int AS churned_cnt,
                count(*)::int AS total_cnt
         FROM public.libraries
         WHERE deleted_at IS NULL
           AND ($1::uuid IS NULL OR id = $1::uuid)
           AND ($2::timestamptz IS NULL OR created_at >= $2::timestamptz)
           AND ($3::timestamptz IS NULL OR created_at <= $3::timestamptz)`,
        [filter.libraryId ?? null, filter.startDate ?? null, filter.endDate ?? null],
      )) as LibraryLifecycleRow[];

      return {
        activeCount: Number(libs?.active_cnt ?? 0),
        churnedCount: Number(libs?.churned_cnt ?? 0),
        totalCount: Number(libs?.total_cnt ?? 0),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsPlatformReportsInternalException) {
        throw err;
      }
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
        'Failed to aggregate platform library lifecycle counts from PostgreSQL.',
      );
    }
  }
}
