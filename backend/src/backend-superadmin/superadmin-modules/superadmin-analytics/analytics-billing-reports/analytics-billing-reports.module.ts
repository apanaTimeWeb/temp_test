// RESPONSIBILITY: NestJS module wiring for analytics-billing-reports: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> AnalyticsBillingReportsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminAnalyticsBillingReportsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-controllers/superadmin-analytics-billing-reports-command.controller.js';
import { SuperadminAnalyticsBillingReportsController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-controllers/superadmin-analytics-billing-reports.controller.js';
import { SuperadminAnalyticsBillingReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-services/superadmin-analytics-billing-reports.service.js';
import { SuperadminAnalyticsBillingReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-read.repository.js';

@Module({
  controllers: [SuperadminAnalyticsBillingReportsController, SuperadminAnalyticsBillingReportsCommandController],
  providers: [SuperadminAnalyticsBillingReportsService, SuperadminAnalyticsBillingReportsReadRepository],
  exports: [SuperadminAnalyticsBillingReportsService],
})
export class AnalyticsBillingReportsModule {}
