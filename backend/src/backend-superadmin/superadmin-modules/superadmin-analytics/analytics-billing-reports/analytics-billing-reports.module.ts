import { Module } from '@nestjs/common';
import { SuperadminAnalyticsBillingReportsController } from './billing-reports-controllers/superadmin-analytics-billing-reports.controller.ts';
import { SuperadminAnalyticsBillingReportsService } from './billing-reports-services/superadmin-analytics-billing-reports.service.ts';

@Module({
  controllers: [SuperadminAnalyticsBillingReportsController],
  providers: [SuperadminAnalyticsBillingReportsService],
  exports: [SuperadminAnalyticsBillingReportsService],
})
export class AnalyticsBillingReportsModule {}
