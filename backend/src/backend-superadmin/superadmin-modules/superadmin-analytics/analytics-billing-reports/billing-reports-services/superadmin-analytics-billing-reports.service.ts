// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable } from '@nestjs/common';

/**
 * superadmin-analytics-billing-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsBillingReportsService {
  getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.analytics.view')) {
      throw new ForbiddenException('ANALYTICS.BILLING_REPORTS.FORBIDDEN');
    }
    return { mrrInr: 412500, arrInr: 4950000, collectionEfficiencyPercent: 97.2, generatedAt: new Date().toISOString() };
  }
}
