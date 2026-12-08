// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

/**
 * superadmin-analytics-security-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsSecurityReportsService {
  getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.analytics.view', 'ANALYTICS.SECURITY_REPORTS.FORBIDDEN');
    return { blockedAttempts24h: 19, mfaAdoptionPercent: 92.5, generatedAt: new Date().toISOString() };
  }
}
