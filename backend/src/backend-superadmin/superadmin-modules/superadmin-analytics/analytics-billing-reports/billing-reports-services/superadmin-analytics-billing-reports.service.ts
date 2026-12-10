// RESPONSIBILITY: Application service for analytics-billing-reports (analytics billing reports): orchestrates SuperadminAnalyticsBillingReportsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminAnalyticsBillingReportsCommandController | SuperadminAnalyticsBillingReportsController -> SuperadminAnalyticsBillingReportsService -> SuperadminAnalyticsBillingReportsReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminAnalyticsBillingReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-read.repository.js';

/**
 * superadmin-analytics-billing-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsBillingReportsService {
  constructor(@Optional() private readonly readRepository?: SuperadminAnalyticsBillingReportsReadRepository) {}

  /**
   * @description Executes getReport operation.
   * @returns Promise resolving to the operation result.
   */
  async getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.analytics.view', 'ANALYTICS.BILLING_REPORTS.FORBIDDEN');
    const { paidMinor, totalMinor } = (await this.readRepository?.getInvoiceTotals()) ?? { paidMinor: 0, totalMinor: 0 };
    const mrrInr = Math.round(paidMinor / 100);
    const collectionEfficiencyPercent = totalMinor > 0 ? Number(((paidMinor / totalMinor) * 100).toFixed(1)) : 100;
    return { mrrInr, arrInr: mrrInr * 12, collectionEfficiencyPercent, generatedAt: new Date().toISOString() };
  }
}
