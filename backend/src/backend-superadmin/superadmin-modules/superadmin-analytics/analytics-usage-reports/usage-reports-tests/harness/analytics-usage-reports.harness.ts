// RESPONSIBILITY: Standalone DI harness wiring analytics-usage-reports repositories and service with an injectable mock DataSource (Rule 20, Gate 8).
// FLOW: unit specs -> createAnalyticsUsageReportsHarness() -> Service + Read/Analytics/Write Repositories

import { SuperadminAnalyticsUsageReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-analytics.repository.js';
import { SuperadminAnalyticsUsageReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-read.repository.js';
import { SuperadminAnalyticsUsageReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-write.repository.js';
import { SuperadminAnalyticsUsageReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-services/superadmin-analytics-usage-reports.service.js';

import type { CoreDataSourceStub } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/contracts/core-contracts.stub.js';

export interface UsageReportsHarness {
  readonly readRepo: SuperadminAnalyticsUsageReportsReadRepository;
  readonly analyticsRepo: SuperadminAnalyticsUsageReportsAnalyticsRepository;
  readonly writeRepo: SuperadminAnalyticsUsageReportsWriteRepository;
  readonly service: SuperadminAnalyticsUsageReportsService;
}

export function createAnalyticsUsageReportsHarness(mockDataSource: CoreDataSourceStub): UsageReportsHarness {
  const readRepo = new SuperadminAnalyticsUsageReportsReadRepository(mockDataSource as never);
  const analyticsRepo = new SuperadminAnalyticsUsageReportsAnalyticsRepository(mockDataSource as never);
  const writeRepo = new SuperadminAnalyticsUsageReportsWriteRepository(mockDataSource as never);
  const service = new SuperadminAnalyticsUsageReportsService(readRepo, analyticsRepo, writeRepo);
  return { readRepo, analyticsRepo, writeRepo, service };
}
