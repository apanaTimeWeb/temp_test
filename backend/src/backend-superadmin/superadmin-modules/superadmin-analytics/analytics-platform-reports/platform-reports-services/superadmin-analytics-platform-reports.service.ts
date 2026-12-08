// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable } from '@nestjs/common';

/**
 * superadmin-analytics-platform-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsPlatformReportsService {
  getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.analytics.view')) {
      throw new ForbiddenException('ANALYTICS.PLATFORM_REPORTS.FORBIDDEN');
    }
    return { activeLibraries: 128, netRetentionPercent: 106.4, churnRatePercent: 1.8, generatedAt: new Date().toISOString() };
  }
}
