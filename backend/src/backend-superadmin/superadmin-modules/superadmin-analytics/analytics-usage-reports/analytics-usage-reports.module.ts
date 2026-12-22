// RESPONSIBILITY: NestJS module wiring for analytics-usage-reports: registers query/command controllers, service, and read/analytics/write repositories (Rule 0A.2, Rule 7).
// FLOW: superadmin-analytics domain aggregator module -> AnalyticsUsageReportsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminAnalyticsUsageReportsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-controllers/superadmin-analytics-usage-reports-command.controller.js';
import { SuperadminAnalyticsUsageReportsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-controllers/superadmin-analytics-usage-reports-query.controller.js';
import { SuperadminAnalyticsUsageReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-analytics.repository.js';
import { SuperadminAnalyticsUsageReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-read.repository.js';
import { SuperadminAnalyticsUsageReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-write.repository.js';
import { SuperadminAnalyticsUsageReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-services/superadmin-analytics-usage-reports.service.js';

@Module({
  controllers: [
    SuperadminAnalyticsUsageReportsQueryController,
    SuperadminAnalyticsUsageReportsCommandController,
  ],
  providers: [
    SuperadminAnalyticsUsageReportsService,
    SuperadminAnalyticsUsageReportsReadRepository,
    SuperadminAnalyticsUsageReportsAnalyticsRepository,
    SuperadminAnalyticsUsageReportsWriteRepository,
  ],
  exports: [SuperadminAnalyticsUsageReportsService],
})
export class AnalyticsUsageReportsModule {}
