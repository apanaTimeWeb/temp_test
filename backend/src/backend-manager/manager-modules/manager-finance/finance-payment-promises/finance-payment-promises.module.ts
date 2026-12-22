// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-payment-promises (Rule 0A.2).
// FLOW: manager domain aggregator module -> FinancePaymentPromisesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerFinancePaymentPromisesCommandController } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-controllers/manager-finance-payment-promises-command.controller.js';
import { ManagerFinancePaymentPromisesQueryController } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-controllers/manager-finance-payment-promises-query.controller.js';
import { ManagerFinancePaymentPromisesReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises-read.repository.js';
import { ManagerFinancePaymentPromisesRepository } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises.repository.js';
import { ManagerFinancePaymentPromisesService } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-services/manager-finance-payment-promises.service.js';

@Module({
  controllers: [ManagerFinancePaymentPromisesQueryController, ManagerFinancePaymentPromisesCommandController],
  providers: [
    ManagerFinancePaymentPromisesReadRepository,
    ManagerFinancePaymentPromisesRepository,
    ManagerFinancePaymentPromisesService,
  ],
  exports: [ManagerFinancePaymentPromisesService],
})
export class FinancePaymentPromisesModule {}
