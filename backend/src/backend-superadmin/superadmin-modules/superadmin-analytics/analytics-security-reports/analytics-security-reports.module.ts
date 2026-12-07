import { Module } from '@nestjs/common';
import { SuperadminAnalyticsSecurityReportsController } from './security-reports-controllers/superadmin-analytics-security-reports.controller.ts';
import { SuperadminAnalyticsSecurityReportsService } from './security-reports-services/superadmin-analytics-security-reports.service.ts';

@Module({
  controllers: [SuperadminAnalyticsSecurityReportsController],
  providers: [SuperadminAnalyticsSecurityReportsService],
  exports: [SuperadminAnalyticsSecurityReportsService],
})
export class AnalyticsSecurityReportsModule {}
