// RESPONSIBILITY: Application service for analytics-security-reports (analytics security reports): orchestrates SuperadminAnalyticsSecurityReportsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminAnalyticsSecurityReportsCommandController | SuperadminAnalyticsSecurityReportsController -> SuperadminAnalyticsSecurityReportsService -> SuperadminAnalyticsSecurityReportsReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminAnalyticsSecurityReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-read.repository.js';

/**
 * superadmin-analytics-security-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsSecurityReportsService {
  constructor(@Optional() private readonly readRepository?: SuperadminAnalyticsSecurityReportsReadRepository) {}

  /**
   * @description Executes getReport operation.
   * @returns Promise resolving to the operation result.
   */
  async getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.analytics.view', 'ANALYTICS.SECURITY_REPORTS.FORBIDDEN');
    const { blockedAttempts24h, mfaUsers, totalUsers } = (await this.readRepository?.getSecurityPostureMetrics()) ?? {
      blockedAttempts24h: 0,
      mfaUsers: 0,
      totalUsers: 0,
    };
    const mfaAdoptionPercent = totalUsers > 0 ? Number(((mfaUsers / totalUsers) * 100).toFixed(1)) : 0;
    return { blockedAttempts24h, mfaAdoptionPercent, generatedAt: new Date().toISOString() };
  }
}
