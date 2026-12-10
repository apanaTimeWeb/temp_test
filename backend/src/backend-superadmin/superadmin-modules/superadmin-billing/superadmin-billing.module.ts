// RESPONSIBILITY: NestJS module wiring for superadmin-billing.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminBillingModule -> controllers/providers

import { Module } from '@nestjs/common';

import { BillingInvoicesModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/billing-invoices.module.js';
import { BillingOutstandingRevenueReportsModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/billing-outstanding-revenue-reports.module.js';
import { BillingTransactionsLedgerModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/billing-transactions-ledger.module.js';

@Module({
  imports: [
    BillingInvoicesModule,
    BillingOutstandingRevenueReportsModule,
    BillingTransactionsLedgerModule,
  ],
  exports: [
    BillingInvoicesModule,
    BillingOutstandingRevenueReportsModule,
    BillingTransactionsLedgerModule,
  ],
})
export class SuperadminBillingModule {}
