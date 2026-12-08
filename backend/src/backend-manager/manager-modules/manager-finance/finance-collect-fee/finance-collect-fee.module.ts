// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-collect-fee (Rule 0A.2).
// FLOW: FinanceCollectFeeModule -> ManagerFinanceModule
import { Module } from '@nestjs/common';
import {
  ManagerFinanceCollectFeeCommandController,
  ManagerFinanceCollectFeeQueryController,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-controllers/manager-finance-collect-fee.controller.js';
import { ManagerFinanceCollectFeeRepository } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee.repository.js';
import { ManagerFinanceCollectFeeService } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-services/manager-finance-collect-fee.service.js';

@Module({
  controllers: [ManagerFinanceCollectFeeQueryController, ManagerFinanceCollectFeeCommandController],
  providers: [ManagerFinanceCollectFeeRepository, ManagerFinanceCollectFeeService],
  exports: [ManagerFinanceCollectFeeService],
})
export class FinanceCollectFeeModule {}
