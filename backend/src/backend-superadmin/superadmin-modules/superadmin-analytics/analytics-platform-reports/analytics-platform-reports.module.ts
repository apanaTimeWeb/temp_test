// RESPONSIBILITY: NestJS module wiring for analytics-platform-reports: registers its controllers, service, and concern-split repositories.
// FLOW: SuperadminAnalyticsModule -> AnalyticsPlatformReportsModule -> controllers/service/repositories

import { Module } from '@nestjs/common';

import { SuperadminAnalyticsPlatformReportsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-controllers/superadmin-analytics-platform-reports-command.controller.js';
import { SuperadminAnalyticsPlatformReportsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-controllers/superadmin-analytics-platform-reports-query.controller.js';
import { SuperadminAnalyticsPlatformReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-analytics.repository.js';
import { SuperadminAnalyticsPlatformReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-read.repository.js';
import { SuperadminAnalyticsPlatformReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-write.repository.js';
import { SuperadminAnalyticsPlatformReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-services/superadmin-analytics-platform-reports.service.js';

@Module({
  controllers: [
    SuperadminAnalyticsPlatformReportsQueryController,
    SuperadminAnalyticsPlatformReportsCommandController,
  ],
  providers: [
    SuperadminAnalyticsPlatformReportsService,
    SuperadminAnalyticsPlatformReportsReadRepository,
    SuperadminAnalyticsPlatformReportsAnalyticsRepository,
    SuperadminAnalyticsPlatformReportsWriteRepository,
  ],
  exports: [SuperadminAnalyticsPlatformReportsService],
})
export class AnalyticsPlatformReportsModule {}
