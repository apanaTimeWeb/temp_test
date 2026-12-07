// RESPONSIBILITY: Pure aggregator NestJS domain module for admin-finance (Rule 2).
import { Module } from '@nestjs/common';
import { FinanceAutoSuspendModule } from './finance-auto-suspend/finance-auto-suspend.module.ts';
import { FinancePaymentsModule } from './finance-payments/finance-payments.module.ts';
import { FinanceReferralsModule } from './finance-referrals/finance-referrals.module.ts';
import { FinanceRefundsModule } from './finance-refunds/finance-refunds.module.ts';
import { FinanceSecurityDepositsModule } from './finance-security-deposits/finance-security-deposits.module.ts';

@Module({
  imports: [
    FinancePaymentsModule,
    FinanceSecurityDepositsModule,
    FinanceRefundsModule,
    FinanceReferralsModule,
    FinanceAutoSuspendModule,
  ],
  exports: [
    FinancePaymentsModule,
    FinanceSecurityDepositsModule,
    FinanceRefundsModule,
    FinanceReferralsModule,
    FinanceAutoSuspendModule,
  ],
})
export class AdminFinanceDomainModule {}
