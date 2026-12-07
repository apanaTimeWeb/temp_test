// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-auto-suspend (Rule 0A.2).
// FLOW: FinanceAutoSuspendModule -> ManagerFinanceModule
import { Module } from '@nestjs/common';
import {
  ManagerFinanceAutoSuspendCommandController,
  ManagerFinanceAutoSuspendQueryController,
} from './auto-suspend-controllers/manager-finance-auto-suspend.controller.ts';
import { ManagerFinanceAutoSuspendRepository } from './auto-suspend-repositories/manager-finance-auto-suspend.repository.ts';
import { ManagerFinanceAutoSuspendService } from './auto-suspend-services/manager-finance-auto-suspend.service.ts';

@Module({
  controllers: [ManagerFinanceAutoSuspendQueryController, ManagerFinanceAutoSuspendCommandController],
  providers: [ManagerFinanceAutoSuspendRepository, ManagerFinanceAutoSuspendService],
  exports: [ManagerFinanceAutoSuspendService],
})
export class FinanceAutoSuspendModule {}
