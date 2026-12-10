// RESPONSIBILITY: Autonomous NestJS sub-module definition for finance-payments.
// FLOW: admin domain aggregator module -> FinancePaymentsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminFinancePaymentsQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-controllers/admin-finance-payments-query.controller.js';
import { AdminFinancePaymentsCommandController } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-controllers/admin-finance-payments-command.controller.js';
import { AdminFinancePaymentsMapper } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments.mapper.js';
import { AdminFinancePaymentsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments.repository.js';
import { AdminFinancePaymentsService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments.service.js';

@Module({
  controllers: [AdminFinancePaymentsQueryController, AdminFinancePaymentsCommandController],
  providers: [AdminFinancePaymentsMapper, AdminFinancePaymentsRepository, AdminFinancePaymentsService],
  exports: [AdminFinancePaymentsService],
})
export class FinancePaymentsModule {}
