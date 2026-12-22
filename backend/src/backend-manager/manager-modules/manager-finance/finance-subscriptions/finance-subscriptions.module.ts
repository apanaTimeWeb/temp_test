// RESPONSIBILITY: Autonomous sub-module NestJS registration for finance-subscriptions (Rule 0A.2).
// FLOW: manager domain aggregator module -> FinanceSubscriptionsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerFinanceSubscriptionsCommandController } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-controllers/manager-finance-subscriptions-command.controller.js';
import { ManagerFinanceSubscriptionsQueryController } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-controllers/manager-finance-subscriptions-query.controller.js';
import { ManagerFinanceSubscriptionsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-read.repository.js';
import { ManagerFinanceSubscriptionsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions.repository.js';
import { ManagerFinanceSubscriptionsService } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-services/manager-finance-subscriptions.service.js';

@Module({
  controllers: [ManagerFinanceSubscriptionsQueryController, ManagerFinanceSubscriptionsCommandController],
  providers: [
    ManagerFinanceSubscriptionsReadRepository,
    ManagerFinanceSubscriptionsRepository,
    ManagerFinanceSubscriptionsService,
  ],
  exports: [ManagerFinanceSubscriptionsService],
})
export class FinanceSubscriptionsModule {}
