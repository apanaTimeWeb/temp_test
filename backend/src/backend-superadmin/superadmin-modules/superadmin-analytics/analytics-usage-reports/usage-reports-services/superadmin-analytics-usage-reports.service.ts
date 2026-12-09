// FLOW: Controller -> Service -> PostgreSQL
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

/**
 * superadmin-analytics-usage-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsUsageReportsService {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  async getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.analytics.view', 'ANALYTICS.USAGE_REPORTS.FORBIDDEN');
    let totalApiCalls30d = 0;
    let totalStorageUsedGb = 0;
    if (this.dataSource?.isInitialized) {
      try {
        const [audit] = (await this.dataSource.query(
          `SELECT count(*)::int AS cnt FROM public.audit_logs WHERE occurred_at >= NOW() - INTERVAL '30 days'`,
        )) as Array<{ cnt?: number }>;
        totalApiCalls30d = Number(audit?.cnt ?? 0);
        const [dbSize] = (await this.dataSource.query(
          `SELECT pg_database_size(current_database())::bigint AS bytes`,
        )) as Array<{ bytes?: string }>;
        totalStorageUsedGb = Number((Number(dbSize?.bytes ?? 0) / (1024 * 1024 * 1024)).toFixed(3));
      } catch {
        // Safe zero metrics
      }
    }
    return { totalApiCalls30d, totalStorageUsedGb, generatedAt: new Date().toISOString() };
  }
}
