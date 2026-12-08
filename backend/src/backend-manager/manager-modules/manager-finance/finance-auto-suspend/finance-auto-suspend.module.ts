// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-auto-suspend (Rule 0A.2).
// FLOW: FinanceAutoSuspendModule -> ManagerFinanceModule
import { Module } from '@nestjs/common';
import {
  ManagerFinanceAutoSuspendCommandController,
  ManagerFinanceAutoSuspendQueryController,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-controllers/manager-finance-auto-suspend.controller.js';
import { ManagerFinanceAutoSuspendRepository } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend.repository.js';
import { ManagerFinanceAutoSuspendService } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-services/manager-finance-auto-suspend.service.js';

@Module({
  controllers: [ManagerFinanceAutoSuspendQueryController, ManagerFinanceAutoSuspendCommandController],
  providers: [ManagerFinanceAutoSuspendRepository, ManagerFinanceAutoSuspendService],
  exports: [ManagerFinanceAutoSuspendService],
})
export class FinanceAutoSuspendModule {}
