// RESPONSIBILITY: NestJS module wiring for superadmin-billing.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminBillingModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AccountingFinancialLedgerModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/accounting-financial-ledger.module.js';
import { BillingInvoicesModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/billing-invoices.module.js';
import { BillingOutstandingRevenueReportsModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/billing-outstanding-revenue-reports.module.js';
import { BillingTransactionsLedgerModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/billing-transactions-ledger.module.js';

@Module({
  imports: [
    AccountingFinancialLedgerModule,
    BillingInvoicesModule,
    BillingOutstandingRevenueReportsModule,
    BillingTransactionsLedgerModule,
  ],
  exports: [
    AccountingFinancialLedgerModule,
    BillingInvoicesModule,
    BillingOutstandingRevenueReportsModule,
    BillingTransactionsLedgerModule,
  ],
})
export class SuperadminBillingModule {}
