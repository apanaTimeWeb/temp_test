// RESPONSIBILITY: Superadmin module artifact for analytics-usage-reports.module.ts.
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
