// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

/**
 * superadmin-analytics-platform-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsPlatformReportsService {
  getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.analytics.view', 'ANALYTICS.PLATFORM_REPORTS.FORBIDDEN');
    return { activeLibraries: 128, netRetentionPercent: 106.4, churnRatePercent: 1.8, generatedAt: new Date().toISOString() };
  }
}
