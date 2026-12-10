// RESPONSIBILITY: NestJS module wiring for analytics-security-reports: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> AnalyticsSecurityReportsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminAnalyticsSecurityReportsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-controllers/superadmin-analytics-security-reports-command.controller.js';
import { SuperadminAnalyticsSecurityReportsController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-controllers/superadmin-analytics-security-reports.controller.js';
import { SuperadminAnalyticsSecurityReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-services/superadmin-analytics-security-reports.service.js';
import { SuperadminAnalyticsSecurityReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-read.repository.js';

@Module({
  controllers: [SuperadminAnalyticsSecurityReportsController, SuperadminAnalyticsSecurityReportsCommandController],
  providers: [SuperadminAnalyticsSecurityReportsService, SuperadminAnalyticsSecurityReportsReadRepository],
  exports: [SuperadminAnalyticsSecurityReportsService],
})
export class AnalyticsSecurityReportsModule {}
