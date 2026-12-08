// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

/**
 * superadmin-analytics-usage-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsUsageReportsService {
  getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.analytics.view', 'ANALYTICS.USAGE_REPORTS.FORBIDDEN');
    return { totalApiCalls30d: 4820000, totalStorageUsedGb: 812.4, generatedAt: new Date().toISOString() };
  }
}
