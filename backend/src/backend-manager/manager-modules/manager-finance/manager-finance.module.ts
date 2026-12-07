// RESPONSIBILITY: Pure aggregator NestJS module for manager-finance (Rule 0A.2 Domain Quarantine).
// FLOW: ManagerFinanceModule -> BackendManagerModule
import { Module } from '@nestjs/common';
import { FinanceAutoSuspendModule } from './finance-auto-suspend/finance-auto-suspend.module.ts';
import { FinanceCollectFeeModule } from './finance-collect-fee/finance-collect-fee.module.ts';
import { FinanceFinesPaymentsModule } from './finance-fines-payments/finance-fines-payments.module.ts';
import { FinancePaymentPromisesModule } from './finance-payment-promises/finance-payment-promises.module.ts';
import { FinanceRenewalsModule } from './finance-renewals/finance-renewals.module.ts';
import { FinanceSecurityDepositsModule } from './finance-security-deposits/finance-security-deposits.module.ts';
import { FinanceSubscriptionsModule } from './finance-subscriptions/finance-subscriptions.module.ts';
import { FinanceTrustScoresModule } from './finance-trust-scores/finance-trust-scores.module.ts';

@Module({
  imports: [FinanceAutoSuspendModule, FinanceCollectFeeModule, FinanceFinesPaymentsModule, FinancePaymentPromisesModule, FinanceRenewalsModule, FinanceSecurityDepositsModule, FinanceSubscriptionsModule, FinanceTrustScoresModule],
  exports: [FinanceAutoSuspendModule, FinanceCollectFeeModule, FinanceFinesPaymentsModule, FinancePaymentPromisesModule, FinanceRenewalsModule, FinanceSecurityDepositsModule, FinanceSubscriptionsModule, FinanceTrustScoresModule],
})
export class ManagerFinanceModule {}
