// RESPONSIBILITY: Pure aggregator NestJS module for manager-finance (Rule 0A.2 Domain Quarantine).
// FLOW: manager domain aggregator module -> ManagerFinanceModule -> controllers/providers

import { Module } from '@nestjs/common';

import { FinanceAutoSuspendModule } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/finance-auto-suspend.module.js';
import { FinanceCollectFeeModule } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/finance-collect-fee.module.js';
import { FinanceFinesPaymentsModule } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/finance-fines-payments.module.js';
import { FinancePaymentPromisesModule } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/finance-payment-promises.module.js';
import { FinanceRenewalsModule } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/finance-renewals.module.js';
import { FinanceSecurityDepositsModule } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/finance-security-deposits.module.js';
import { FinanceSubscriptionsModule } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/finance-subscriptions.module.js';
import { FinanceTrustScoresModule } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/finance-trust-scores.module.js';

@Module({
  imports: [FinanceAutoSuspendModule, FinanceCollectFeeModule, FinanceFinesPaymentsModule, FinancePaymentPromisesModule, FinanceRenewalsModule, FinanceSecurityDepositsModule, FinanceSubscriptionsModule, FinanceTrustScoresModule],
  exports: [FinanceAutoSuspendModule, FinanceCollectFeeModule, FinanceFinesPaymentsModule, FinancePaymentPromisesModule, FinanceRenewalsModule, FinanceSecurityDepositsModule, FinanceSubscriptionsModule, FinanceTrustScoresModule],
})
export class ManagerFinanceModule {}
