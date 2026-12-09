import { Module } from '@nestjs/common';
import { SuperadminAnalyticsSecurityReportsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-controllers/superadmin-analytics-security-reports-command.controller.js';
import { SuperadminAnalyticsSecurityReportsController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-controllers/superadmin-analytics-security-reports.controller.js';
import { SuperadminAnalyticsSecurityReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-services/superadmin-analytics-security-reports.service.js';

@Module({
  controllers: [SuperadminAnalyticsSecurityReportsController, SuperadminAnalyticsSecurityReportsCommandController],
  providers: [SuperadminAnalyticsSecurityReportsService],
  exports: [SuperadminAnalyticsSecurityReportsService],
})
export class AnalyticsSecurityReportsModule {}
