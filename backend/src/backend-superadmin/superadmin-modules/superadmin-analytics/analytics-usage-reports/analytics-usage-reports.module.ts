// RESPONSIBILITY: NestJS module wiring for analytics-usage-reports: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> AnalyticsUsageReportsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminAnalyticsUsageReportsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-controllers/superadmin-analytics-usage-reports-command.controller.js';
import { SuperadminAnalyticsUsageReportsController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-controllers/superadmin-analytics-usage-reports.controller.js';
import { SuperadminAnalyticsUsageReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-services/superadmin-analytics-usage-reports.service.js';
import { SuperadminAnalyticsUsageReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-read.repository.js';

@Module({
  controllers: [SuperadminAnalyticsUsageReportsController, SuperadminAnalyticsUsageReportsCommandController],
  providers: [SuperadminAnalyticsUsageReportsService, SuperadminAnalyticsUsageReportsReadRepository],
  exports: [SuperadminAnalyticsUsageReportsService],
})
export class AnalyticsUsageReportsModule {}
