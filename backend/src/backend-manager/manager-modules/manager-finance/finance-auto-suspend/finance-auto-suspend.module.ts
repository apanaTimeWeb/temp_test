// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-auto-suspend (Rule 0A.2).
// FLOW: manager domain aggregator module -> FinanceAutoSuspendModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerFinanceAutoSuspendCommandController } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-controllers/manager-finance-auto-suspend-command.controller.js';
import { ManagerFinanceAutoSuspendQueryController } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-controllers/manager-finance-auto-suspend-query.controller.js';
import { ManagerFinanceAutoSuspendReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend-read.repository.js';
import { ManagerFinanceAutoSuspendRepository } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend.repository.js';
import { ManagerFinanceAutoSuspendService } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-services/manager-finance-auto-suspend.service.js';

@Module({
  controllers: [ManagerFinanceAutoSuspendQueryController, ManagerFinanceAutoSuspendCommandController],
  providers: [
    ManagerFinanceAutoSuspendReadRepository,
    ManagerFinanceAutoSuspendRepository,
    ManagerFinanceAutoSuspendService,
  ],
  exports: [ManagerFinanceAutoSuspendService],
})
export class FinanceAutoSuspendModule {}
