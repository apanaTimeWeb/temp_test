// RESPONSIBILITY: Pure aggregator NestJS domain module for admin-finance (Rule 2).
// FLOW: admin domain aggregator module -> AdminFinanceDomainModule -> controllers/providers

import { Module } from '@nestjs/common';

import { FinanceAutoSuspendModule } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/finance-auto-suspend.module.js';
import { FinancePaymentsModule } from '@/backend-admin/admin-modules/admin-finance/finance-payments/finance-payments.module.js';
import { FinanceReferralsModule } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/finance-referrals.module.js';
import { FinanceRefundsModule } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/finance-refunds.module.js';
import { FinanceSecurityDepositsModule } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/finance-security-deposits.module.js';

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
