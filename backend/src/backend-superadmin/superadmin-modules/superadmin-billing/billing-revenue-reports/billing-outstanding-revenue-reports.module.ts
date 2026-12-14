// RESPONSIBILITY: NestJS module wiring for billing-outstanding-revenue-reports: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> BillingOutstandingRevenueReportsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminBillingOutstandingRevenueReportsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-controllers/superadmin-billing-outstanding-revenue-reports-command.controller.js';
import { SuperadminBillingOutstandingRevenueReportsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-controllers/superadmin-billing-outstanding-revenue-reports-query.controller.js';
import { SuperadminBillingOutstandingRevenueReportsResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-mappers/superadmin-billing-outstanding-revenue-reports-response.mapper.js';
import { SuperadminBillingOutstandingRevenueReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-read.repository.js';
import { SuperadminBillingOutstandingRevenueReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-write.repository.js';
import { SuperadminBillingOutstandingRevenueReportsCommandService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-services/superadmin-billing-outstanding-revenue-reports-command.service.js';
import { SuperadminBillingOutstandingRevenueReportsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-services/superadmin-billing-outstanding-revenue-reports-query.service.js';

@Module({
  controllers: [
    SuperadminBillingOutstandingRevenueReportsQueryController,
    SuperadminBillingOutstandingRevenueReportsCommandController,
  ],
  providers: [
    SuperadminBillingOutstandingRevenueReportsReadRepository,
    SuperadminBillingOutstandingRevenueReportsWriteRepository,
    SuperadminBillingOutstandingRevenueReportsResponseMapper,
    SuperadminBillingOutstandingRevenueReportsQueryService,
    SuperadminBillingOutstandingRevenueReportsCommandService,
  ],
  exports: [SuperadminBillingOutstandingRevenueReportsQueryService],
})
export class BillingOutstandingRevenueReportsModule {}
