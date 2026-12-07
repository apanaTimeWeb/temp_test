// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-renewals (Rule 0A.2).
// FLOW: FinanceRenewalsModule -> ManagerFinanceModule
import { Module } from '@nestjs/common';
import {
  ManagerFinanceRenewalsCommandController,
  ManagerFinanceRenewalsQueryController,
} from './renewals-controllers/manager-finance-renewals.controller.ts';
import { ManagerFinanceRenewalsRepository } from './renewals-repositories/manager-finance-renewals.repository.ts';
import { ManagerFinanceRenewalsService } from './renewals-services/manager-finance-renewals.service.ts';

@Module({
  controllers: [ManagerFinanceRenewalsQueryController, ManagerFinanceRenewalsCommandController],
  providers: [ManagerFinanceRenewalsRepository, ManagerFinanceRenewalsService],
  exports: [ManagerFinanceRenewalsService],
})
export class FinanceRenewalsModule {}
