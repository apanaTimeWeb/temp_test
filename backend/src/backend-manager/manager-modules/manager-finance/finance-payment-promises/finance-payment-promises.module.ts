// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-payment-promises (Rule 0A.2).
// FLOW: FinancePaymentPromisesModule -> ManagerFinanceModule
import { Module } from '@nestjs/common';
import {
  ManagerFinancePaymentPromisesCommandController,
  ManagerFinancePaymentPromisesQueryController,
} from './payment-promises-controllers/manager-finance-payment-promises.controller.ts';
import { ManagerFinancePaymentPromisesRepository } from './payment-promises-repositories/manager-finance-payment-promises.repository.ts';
import { ManagerFinancePaymentPromisesService } from './payment-promises-services/manager-finance-payment-promises.service.ts';

@Module({
  controllers: [ManagerFinancePaymentPromisesQueryController, ManagerFinancePaymentPromisesCommandController],
  providers: [ManagerFinancePaymentPromisesRepository, ManagerFinancePaymentPromisesService],
  exports: [ManagerFinancePaymentPromisesService],
})
export class FinancePaymentPromisesModule {}
