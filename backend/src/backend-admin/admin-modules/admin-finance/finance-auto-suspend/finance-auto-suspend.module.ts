// RESPONSIBILITY: Autonomous NestJS sub-module definition for finance-auto-suspend.
// FLOW: admin domain aggregator module -> FinanceAutoSuspendModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminFinanceAutoSuspendQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-controllers/admin-finance-auto-suspend-query.controller.js';
import { AdminFinanceAutoSuspendCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-controllers/admin-finance-auto-suspend-command.controller.js';
import { AdminFinanceAutoSuspendRepository } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-repositories/admin-finance-auto-suspend.repository.js';
import { AdminFinanceAutoSuspendService } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-services/admin-finance-auto-suspend.service.js';

@Module({
  controllers: [AdminFinanceAutoSuspendQueryController, AdminFinanceAutoSuspendCommandController],
  providers: [AdminFinanceAutoSuspendRepository, AdminFinanceAutoSuspendService],
  exports: [AdminFinanceAutoSuspendService],
})
export class FinanceAutoSuspendModule {}
