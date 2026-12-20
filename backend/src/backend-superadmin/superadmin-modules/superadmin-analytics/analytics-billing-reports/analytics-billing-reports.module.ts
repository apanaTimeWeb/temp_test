// RESPONSIBILITY: NestJS module wiring for analytics-billing-reports: registers its controllers, service, and concern-split repositories.
// FLOW: SuperadminAnalyticsModule -> AnalyticsBillingReportsModule -> controllers/service/repositories

import { Module } from '@nestjs/common';

import { SuperadminAnalyticsBillingReportsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-controllers/superadmin-analytics-billing-reports-command.controller.js';
import { SuperadminAnalyticsBillingReportsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-controllers/superadmin-analytics-billing-reports-query.controller.js';
import { SuperadminAnalyticsBillingReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-analytics.repository.js';
import { SuperadminAnalyticsBillingReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-read.repository.js';
import { SuperadminAnalyticsBillingReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-write.repository.js';
import { SuperadminAnalyticsBillingReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-services/superadmin-analytics-billing-reports.service.js';

@Module({
  controllers: [
    SuperadminAnalyticsBillingReportsQueryController,
    SuperadminAnalyticsBillingReportsCommandController,
  ],
  providers: [
    SuperadminAnalyticsBillingReportsService,
    SuperadminAnalyticsBillingReportsReadRepository,
    SuperadminAnalyticsBillingReportsAnalyticsRepository,
    SuperadminAnalyticsBillingReportsWriteRepository,
  ],
  exports: [SuperadminAnalyticsBillingReportsService],
})
export class AnalyticsBillingReportsModule {}
