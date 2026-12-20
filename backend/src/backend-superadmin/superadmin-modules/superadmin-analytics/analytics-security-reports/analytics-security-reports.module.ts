// RESPONSIBILITY: NestJS module wiring for analytics-security-reports: registers its controllers, service, and read/analytics/write repositories (Rule 0A.2, Rule 7).
// FLOW: superadmin-analytics domain aggregator module -> AnalyticsSecurityReportsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminAnalyticsSecurityReportsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-controllers/superadmin-analytics-security-reports-command.controller.js';
import { SuperadminAnalyticsSecurityReportsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-controllers/superadmin-analytics-security-reports-query.controller.js';
import { SuperadminAnalyticsSecurityReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-analytics.repository.js';
import { SuperadminAnalyticsSecurityReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-read.repository.js';
import { SuperadminAnalyticsSecurityReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-write.repository.js';
import { SuperadminAnalyticsSecurityReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-services/superadmin-analytics-security-reports.service.js';

@Module({
  controllers: [
    SuperadminAnalyticsSecurityReportsQueryController,
    SuperadminAnalyticsSecurityReportsCommandController,
  ],
  providers: [
    SuperadminAnalyticsSecurityReportsService,
    SuperadminAnalyticsSecurityReportsReadRepository,
    SuperadminAnalyticsSecurityReportsAnalyticsRepository,
    SuperadminAnalyticsSecurityReportsWriteRepository,
  ],
  exports: [SuperadminAnalyticsSecurityReportsService],
})
export class AnalyticsSecurityReportsModule {}
