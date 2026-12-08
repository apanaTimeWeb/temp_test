// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable } from '@nestjs/common';

/**
 * superadmin-analytics-security-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsSecurityReportsService {
  getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.analytics.view')) {
      throw new ForbiddenException('ANALYTICS.SECURITY_REPORTS.FORBIDDEN');
    }
    return { blockedAttempts24h: 19, mfaAdoptionPercent: 92.5, generatedAt: new Date().toISOString() };
  }
}
