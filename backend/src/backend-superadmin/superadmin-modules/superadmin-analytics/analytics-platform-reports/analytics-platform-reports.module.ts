// RESPONSIBILITY: Superadmin module artifact for analytics-platform-reports.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminAnalyticsPlatformReportsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-controllers/superadmin-analytics-platform-reports-command.controller.js';
import { SuperadminAnalyticsPlatformReportsController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-controllers/superadmin-analytics-platform-reports.controller.js';
import { SuperadminAnalyticsPlatformReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-services/superadmin-analytics-platform-reports.service.js';
import { SuperadminAnalyticsPlatformReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-read.repository.js';

@Module({
  controllers: [SuperadminAnalyticsPlatformReportsController, SuperadminAnalyticsPlatformReportsCommandController],
  providers: [SuperadminAnalyticsPlatformReportsService, SuperadminAnalyticsPlatformReportsReadRepository],
  exports: [SuperadminAnalyticsPlatformReportsService],
})
export class AnalyticsPlatformReportsModule {}
