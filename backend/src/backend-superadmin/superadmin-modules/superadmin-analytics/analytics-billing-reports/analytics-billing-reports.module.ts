import { Module } from '@nestjs/common';
import { SuperadminAnalyticsBillingReportsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-controllers/superadmin-analytics-billing-reports-command.controller.js';
import { SuperadminAnalyticsBillingReportsController } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-controllers/superadmin-analytics-billing-reports.controller.js';
import { SuperadminAnalyticsBillingReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-services/superadmin-analytics-billing-reports.service.js';

@Module({
  controllers: [SuperadminAnalyticsBillingReportsController, SuperadminAnalyticsBillingReportsCommandController],
  providers: [SuperadminAnalyticsBillingReportsService],
  exports: [SuperadminAnalyticsBillingReportsService],
})
export class AnalyticsBillingReportsModule {}
