// RESPONSIBILITY: Autonomous NestJS sub-module definition for finance-payments.
import { Module } from '@nestjs/common';
import {
  AdminFinancePaymentsCommandController,
  AdminFinancePaymentsQueryController,
} from './payments-controllers/admin-finance-payments.controller.ts';
import { AdminFinancePaymentsMapper } from './payments-mappers/admin-finance-payments.mapper.ts';
import { AdminFinancePaymentsRepository } from './payments-repositories/admin-finance-payments.repository.ts';
import { AdminFinancePaymentsService } from './payments-services/admin-finance-payments.service.ts';

@Module({
  controllers: [AdminFinancePaymentsQueryController, AdminFinancePaymentsCommandController],
  providers: [AdminFinancePaymentsMapper, AdminFinancePaymentsRepository, AdminFinancePaymentsService],
  exports: [AdminFinancePaymentsService],
})
export class FinancePaymentsModule {}
