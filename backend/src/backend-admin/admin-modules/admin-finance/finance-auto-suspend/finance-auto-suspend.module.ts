// RESPONSIBILITY: Autonomous NestJS sub-module definition for finance-auto-suspend.
import { Module } from '@nestjs/common';
import {
  AdminFinanceAutoSuspendCommandController,
  AdminFinanceAutoSuspendQueryController,
} from './auto-suspend-controllers/admin-finance-auto-suspend.controller.ts';
import { AdminFinanceAutoSuspendRepository } from './auto-suspend-repositories/admin-finance-auto-suspend.repository.ts';
import { AdminFinanceAutoSuspendService } from './auto-suspend-services/admin-finance-auto-suspend.service.ts';

@Module({
  controllers: [AdminFinanceAutoSuspendQueryController, AdminFinanceAutoSuspendCommandController],
  providers: [AdminFinanceAutoSuspendRepository, AdminFinanceAutoSuspendService],
  exports: [AdminFinanceAutoSuspendService],
})
export class FinanceAutoSuspendModule {}
