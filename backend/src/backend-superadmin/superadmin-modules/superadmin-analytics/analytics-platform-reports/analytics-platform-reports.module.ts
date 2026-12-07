import { Module } from '@nestjs/common';
import { SuperadminAnalyticsPlatformReportsController } from './platform-reports-controllers/superadmin-analytics-platform-reports.controller.ts';
import { SuperadminAnalyticsPlatformReportsService } from './platform-reports-services/superadmin-analytics-platform-reports.service.ts';

@Module({
  controllers: [SuperadminAnalyticsPlatformReportsController],
  providers: [SuperadminAnalyticsPlatformReportsService],
  exports: [SuperadminAnalyticsPlatformReportsService],
})
export class AnalyticsPlatformReportsModule {}
