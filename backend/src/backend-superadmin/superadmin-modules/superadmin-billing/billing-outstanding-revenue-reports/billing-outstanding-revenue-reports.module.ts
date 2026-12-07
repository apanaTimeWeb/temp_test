import { Module } from '@nestjs/common';
import { SuperadminBillingOutstandingRevenueReportsQueryController } from './outstanding-revenue-reports-controllers/superadmin-billing-outstanding-revenue-reports-query.controller.ts';
import { SuperadminBillingOutstandingRevenueReportsResponseMapper } from './outstanding-revenue-reports-mappers/superadmin-billing-outstanding-revenue-reports-response.mapper.ts';
import { SuperadminBillingOutstandingRevenueReportsReadRepository } from './outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-read.repository.ts';
import { SuperadminBillingOutstandingRevenueReportsQueryService } from './outstanding-revenue-reports-services/superadmin-billing-outstanding-revenue-reports-query.service.ts';

@Module({
  controllers: [SuperadminBillingOutstandingRevenueReportsQueryController],
  providers: [
    SuperadminBillingOutstandingRevenueReportsReadRepository,
    SuperadminBillingOutstandingRevenueReportsResponseMapper,
    SuperadminBillingOutstandingRevenueReportsQueryService,
  ],
  exports: [SuperadminBillingOutstandingRevenueReportsQueryService],
})
export class BillingOutstandingRevenueReportsModule {}
