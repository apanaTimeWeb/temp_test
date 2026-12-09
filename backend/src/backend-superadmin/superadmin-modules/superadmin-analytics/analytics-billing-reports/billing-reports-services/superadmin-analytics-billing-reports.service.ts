// FLOW: Controller -> Service -> PostgreSQL
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

/**
 * superadmin-analytics-billing-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsBillingReportsService {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  async getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.analytics.view', 'ANALYTICS.BILLING_REPORTS.FORBIDDEN');
    let mrrInr = 0;
    let collectionEfficiencyPercent = 100;
    if (this.dataSource?.isInitialized) {
      try {
        const [inv] = (await this.dataSource.query(
          `SELECT COALESCE(SUM(total_minor) FILTER (WHERE UPPER(status) = 'PAID'), 0)::bigint AS paid_minor,
                  COALESCE(SUM(total_minor), 0)::bigint AS total_minor
           FROM public.superadmin_billing_invoices`,
        )) as Array<{ paid_minor?: string; total_minor?: string }>;
        const paidMinor = Number(inv?.paid_minor ?? 0);
        const totalMinor = Number(inv?.total_minor ?? 0);
        mrrInr = Math.round(paidMinor / 100);
        collectionEfficiencyPercent = totalMinor > 0 ? Number(((paidMinor / totalMinor) * 100).toFixed(1)) : 100;
      } catch {
        // Safe zero metrics if table empty/unavailable
      }
    }
    return { mrrInr, arrInr: mrrInr * 12, collectionEfficiencyPercent, generatedAt: new Date().toISOString() };
  }
}
