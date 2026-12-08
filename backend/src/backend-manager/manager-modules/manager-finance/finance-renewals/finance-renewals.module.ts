// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-renewals (Rule 0A.2).
// FLOW: FinanceRenewalsModule -> ManagerFinanceModule
import { Module } from '@nestjs/common';
import {
  ManagerFinanceRenewalsCommandController,
  ManagerFinanceRenewalsQueryController,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-controllers/manager-finance-renewals.controller.js';
import { ManagerFinanceRenewalsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals.repository.js';
import { ManagerFinanceRenewalsService } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-services/manager-finance-renewals.service.js';

@Module({
  controllers: [ManagerFinanceRenewalsQueryController, ManagerFinanceRenewalsCommandController],
  providers: [ManagerFinanceRenewalsRepository, ManagerFinanceRenewalsService],
  exports: [ManagerFinanceRenewalsService],
})
export class FinanceRenewalsModule {}
