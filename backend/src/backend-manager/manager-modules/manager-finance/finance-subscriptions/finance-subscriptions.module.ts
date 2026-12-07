// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-subscriptions (Rule 0A.2).
// FLOW: FinanceSubscriptionsModule -> ManagerFinanceModule
import { Module } from '@nestjs/common';
import {
  ManagerFinanceSubscriptionsCommandController,
  ManagerFinanceSubscriptionsQueryController,
} from './subscriptions-controllers/manager-finance-subscriptions.controller.ts';
import { ManagerFinanceSubscriptionsRepository } from './subscriptions-repositories/manager-finance-subscriptions.repository.ts';
import { ManagerFinanceSubscriptionsService } from './subscriptions-services/manager-finance-subscriptions.service.ts';

@Module({
  controllers: [ManagerFinanceSubscriptionsQueryController, ManagerFinanceSubscriptionsCommandController],
  providers: [ManagerFinanceSubscriptionsRepository, ManagerFinanceSubscriptionsService],
  exports: [ManagerFinanceSubscriptionsService],
})
export class FinanceSubscriptionsModule {}
