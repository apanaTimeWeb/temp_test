// RESPONSIBILITY: Application service for analytics-usage-reports (analytics usage reports): orchestrates SuperadminAnalyticsUsageReportsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminAnalyticsUsageReportsCommandController | SuperadminAnalyticsUsageReportsController -> SuperadminAnalyticsUsageReportsService -> SuperadminAnalyticsUsageReportsReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminAnalyticsUsageReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-read.repository.js';

/**
 * superadmin-analytics-usage-reports.service implementation.
 */
@Injectable()
export class SuperadminAnalyticsUsageReportsService {
  constructor(@Optional() private readonly readRepository?: SuperadminAnalyticsUsageReportsReadRepository) {}

  /**
   * @description Executes getReport operation.
   * @returns Promise resolving to the operation result.
   */
  async getReport(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.analytics.view', 'ANALYTICS.USAGE_REPORTS.FORBIDDEN');
    const { totalApiCalls30d, databaseBytes } = (await this.readRepository?.getUsageMetrics()) ?? {
      totalApiCalls30d: 0,
      databaseBytes: 0,
    };
    const totalStorageUsedGb = Number((databaseBytes / (1024 * 1024 * 1024)).toFixed(3));
    return { totalApiCalls30d, totalStorageUsedGb, generatedAt: new Date().toISOString() };
  }
}
