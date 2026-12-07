// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-collect-fee (Rule 0A.2).
// FLOW: FinanceCollectFeeModule -> ManagerFinanceModule
import { Module } from '@nestjs/common';
import {
  ManagerFinanceCollectFeeCommandController,
  ManagerFinanceCollectFeeQueryController,
} from './collect-fee-controllers/manager-finance-collect-fee.controller.ts';
import { ManagerFinanceCollectFeeRepository } from './collect-fee-repositories/manager-finance-collect-fee.repository.ts';
import { ManagerFinanceCollectFeeService } from './collect-fee-services/manager-finance-collect-fee.service.ts';

@Module({
  controllers: [ManagerFinanceCollectFeeQueryController, ManagerFinanceCollectFeeCommandController],
  providers: [ManagerFinanceCollectFeeRepository, ManagerFinanceCollectFeeService],
  exports: [ManagerFinanceCollectFeeService],
})
export class FinanceCollectFeeModule {}
