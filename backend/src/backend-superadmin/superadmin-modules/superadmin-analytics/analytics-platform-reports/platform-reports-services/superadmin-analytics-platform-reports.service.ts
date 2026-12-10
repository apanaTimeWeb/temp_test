// RESPONSIBILITY: Application service for analytics-platform-reports (analytics platform reports): orchestrates SuperadminAnalyticsPlatformReportsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminAnalyticsPlatformReportsCommandController | SuperadminAnalyticsPlatformReportsController -> SuperadminAnalyticsPlatformReportsService -> SuperadminAnalyticsPlatformReportsReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminAnalyticsPlatformReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-read.repository.js';

/**
 * superadmin-analytics-platform-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsPlatformReportsService {
  constructor(@Optional() private readonly readRepository?: SuperadminAnalyticsPlatformReportsReadRepository) {}

  /**
   * @description Executes getReport operation.
   * @returns Promise resolving to the operation result.
   */
  async getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.analytics.view', 'ANALYTICS.PLATFORM_REPORTS.FORBIDDEN');
    const { activeCount, churnedCount, totalCount } = (await this.readRepository?.getLibraryLifecycleCounts()) ?? {
      activeCount: 0,
      churnedCount: 0,
      totalCount: 0,
    };
    const churnRatePercent = totalCount > 0 ? Number(((churnedCount / totalCount) * 100).toFixed(1)) : 0;
    const netRetentionPercent = totalCount > 0 ? Number((100 - churnRatePercent).toFixed(1)) : 100;
    return { activeLibraries: activeCount, netRetentionPercent, churnRatePercent, generatedAt: new Date().toISOString() };
  }
}
