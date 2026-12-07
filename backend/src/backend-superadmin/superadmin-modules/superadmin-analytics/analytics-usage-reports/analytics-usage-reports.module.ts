import { Module } from '@nestjs/common';
import { SuperadminAnalyticsUsageReportsController } from './usage-reports-controllers/superadmin-analytics-usage-reports.controller.ts';
import { SuperadminAnalyticsUsageReportsService } from './usage-reports-services/superadmin-analytics-usage-reports.service.ts';

@Module({
  controllers: [SuperadminAnalyticsUsageReportsController],
  providers: [SuperadminAnalyticsUsageReportsService],
  exports: [SuperadminAnalyticsUsageReportsService],
})
export class AnalyticsUsageReportsModule {}
