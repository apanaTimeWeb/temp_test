// RESPONSIBILITY: Executes PostgreSQL read queries for superadmin platform analytics reports.
// FLOW: SuperadminAnalyticsPlatformReportsService -> SuperadminAnalyticsPlatformReportsReadRepository -> PostgreSQL (libraries)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

@Injectable()
export class SuperadminAnalyticsPlatformReportsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Counts active, churned, and total non-deleted libraries.
   * @returns Object containing activeCount, churnedCount, and totalCount.
   */
  async getLibraryLifecycleCounts(): Promise<{ activeCount: number; churnedCount: number; totalCount: number }> {
    if (!this.dataSource?.isInitialized) return { activeCount: 0, churnedCount: 0, totalCount: 0 };
    try {
      const [libs] = (await this.dataSource.query(
        `SELECT count(*) FILTER (WHERE UPPER(status) = 'ACTIVE')::int AS active_cnt,
                count(*) FILTER (WHERE UPPER(status) IN ('SUSPENDED', 'ARCHIVED', 'CHURNED'))::int AS churned_cnt,
                count(*)::int AS total_cnt
         FROM public.libraries WHERE deleted_at IS NULL`,
      )) as Array<{ active_cnt?: number; churned_cnt?: number; total_cnt?: number }>;
      return {
        activeCount: Number(libs?.active_cnt ?? 0),
        churnedCount: Number(libs?.churned_cnt ?? 0),
        totalCount: Number(libs?.total_cnt ?? 0),
      };
    } catch {
      return { activeCount: 0, churnedCount: 0, totalCount: 0 };
    }
  }
}
