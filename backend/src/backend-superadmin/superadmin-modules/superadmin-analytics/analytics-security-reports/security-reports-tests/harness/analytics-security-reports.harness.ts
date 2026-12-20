// RESPONSIBILITY: Standalone DI harness wiring analytics-security-reports repositories and service with an injectable mock DataSource (Rule 20, Gate 8).
// FLOW: unit specs -> createAnalyticsSecurityReportsHarness() -> Service + Read/Analytics/Write Repositories

import { SuperadminAnalyticsSecurityReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-analytics.repository.js';
import { SuperadminAnalyticsSecurityReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-read.repository.js';
import { SuperadminAnalyticsSecurityReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-write.repository.js';
import { SuperadminAnalyticsSecurityReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-services/superadmin-analytics-security-reports.service.js';

import type { CoreDataSourceStub } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/contracts/core-contracts.stub.js';

export interface SecurityReportsHarness {
  readonly readRepo: SuperadminAnalyticsSecurityReportsReadRepository;
  readonly analyticsRepo: SuperadminAnalyticsSecurityReportsAnalyticsRepository;
  readonly writeRepo: SuperadminAnalyticsSecurityReportsWriteRepository;
  readonly service: SuperadminAnalyticsSecurityReportsService;
}

export function createAnalyticsSecurityReportsHarness(mockDataSource: CoreDataSourceStub): SecurityReportsHarness {
  const readRepo = new SuperadminAnalyticsSecurityReportsReadRepository(mockDataSource as never);
  const analyticsRepo = new SuperadminAnalyticsSecurityReportsAnalyticsRepository(mockDataSource as never);
  const writeRepo = new SuperadminAnalyticsSecurityReportsWriteRepository(mockDataSource as never);
  const service = new SuperadminAnalyticsSecurityReportsService(readRepo, analyticsRepo, writeRepo);

  return { readRepo, analyticsRepo, writeRepo, service };
}
