// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable } from '@nestjs/common';

/**
 * superadmin-analytics-usage-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsUsageReportsService {
  getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.analytics.view')) {
      throw new ForbiddenException('ANALYTICS.USAGE_REPORTS.FORBIDDEN');
    }
    return { totalApiCalls30d: 4820000, totalStorageUsedGb: 812.4, generatedAt: new Date().toISOString() };
  }
}
