// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-collect-fee (Rule 0A.2).
// FLOW: manager domain aggregator module -> FinanceCollectFeeModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerFinanceCollectFeeCommandController } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-controllers/manager-finance-collect-fee-command.controller.js';
import { ManagerFinanceCollectFeeQueryController } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-controllers/manager-finance-collect-fee-query.controller.js';
import { ManagerFinanceCollectFeeReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-read.repository.js';
import { ManagerFinanceCollectFeeRepository } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee.repository.js';
import { ManagerFinanceCollectFeeService } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-services/manager-finance-collect-fee.service.js';

@Module({
  controllers: [ManagerFinanceCollectFeeQueryController, ManagerFinanceCollectFeeCommandController],
  providers: [
    ManagerFinanceCollectFeeReadRepository,
    ManagerFinanceCollectFeeRepository,
    ManagerFinanceCollectFeeService,
  ],
  exports: [ManagerFinanceCollectFeeService],
})
export class FinanceCollectFeeModule {}
