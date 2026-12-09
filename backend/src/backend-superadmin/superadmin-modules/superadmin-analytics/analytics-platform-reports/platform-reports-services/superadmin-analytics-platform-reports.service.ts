// FLOW: Controller -> Service -> PostgreSQL
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

/**
 * superadmin-analytics-platform-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsPlatformReportsService {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  async getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.analytics.view', 'ANALYTICS.PLATFORM_REPORTS.FORBIDDEN');
    let activeLibraries = 0;
    let churnRatePercent = 0;
    let netRetentionPercent = 100;
    if (this.dataSource?.isInitialized) {
      try {
        const [libs] = (await this.dataSource.query(
          `SELECT count(*) FILTER (WHERE UPPER(status) = 'ACTIVE')::int AS active_cnt,
                  count(*) FILTER (WHERE UPPER(status) IN ('SUSPENDED', 'ARCHIVED', 'CHURNED'))::int AS churned_cnt,
                  count(*)::int AS total_cnt
           FROM public.libraries WHERE deleted_at IS NULL`,
        )) as Array<{ active_cnt?: number; churned_cnt?: number; total_cnt?: number }>;
        activeLibraries = Number(libs?.active_cnt ?? 0);
        const total = Number(libs?.total_cnt ?? 0);
        const churned = Number(libs?.churned_cnt ?? 0);
        churnRatePercent = total > 0 ? Number(((churned / total) * 100).toFixed(1)) : 0;
        netRetentionPercent = total > 0 ? Number((100 - churnRatePercent).toFixed(1)) : 100;
      } catch {
        // Safe zero metrics
      }
    }
    return { activeLibraries, netRetentionPercent, churnRatePercent, generatedAt: new Date().toISOString() };
  }
}
