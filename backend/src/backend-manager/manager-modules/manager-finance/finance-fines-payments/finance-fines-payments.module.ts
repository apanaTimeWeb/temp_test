// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-fines-payments (Rule 0A.2).
// FLOW: manager domain aggregator module -> FinanceFinesPaymentsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerFinanceFinesPaymentsCommandController } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-controllers/manager-finance-fines-payments-command.controller.js';
import { ManagerFinanceFinesPaymentsQueryController } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-controllers/manager-finance-fines-payments-query.controller.js';
import { ManagerFinanceFinesPaymentsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-read.repository.js';
import { ManagerFinanceFinesPaymentsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments.repository.js';
import { ManagerFinanceFinesPaymentsService } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-services/manager-finance-fines-payments.service.js';

@Module({
  controllers: [ManagerFinanceFinesPaymentsQueryController, ManagerFinanceFinesPaymentsCommandController],
  providers: [
    ManagerFinanceFinesPaymentsReadRepository,
    ManagerFinanceFinesPaymentsRepository,
    ManagerFinanceFinesPaymentsService,
  ],
  exports: [ManagerFinanceFinesPaymentsService],
})
export class FinanceFinesPaymentsModule {}
