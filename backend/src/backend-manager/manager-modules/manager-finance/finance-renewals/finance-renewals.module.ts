// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-renewals (Rule 0A.2).
// FLOW: manager domain aggregator module -> FinanceRenewalsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerFinanceRenewalsCommandController } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-controllers/manager-finance-renewals-command.controller.js';
import { ManagerFinanceRenewalsQueryController } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-controllers/manager-finance-renewals-query.controller.js';
import { ManagerFinanceRenewalsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-read.repository.js';
import { ManagerFinanceRenewalsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals.repository.js';
import { ManagerFinanceRenewalsService } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-services/manager-finance-renewals.service.js';

@Module({
  controllers: [ManagerFinanceRenewalsQueryController, ManagerFinanceRenewalsCommandController],
  providers: [
    ManagerFinanceRenewalsReadRepository,
    ManagerFinanceRenewalsRepository,
    ManagerFinanceRenewalsService,
  ],
  exports: [ManagerFinanceRenewalsService],
})
export class FinanceRenewalsModule {}
