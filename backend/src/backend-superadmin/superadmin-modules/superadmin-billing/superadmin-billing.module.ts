import { Module } from '@nestjs/common';
import { BillingInvoicesModule } from './billing-invoices/billing-invoices.module.ts';
import { BillingOutstandingRevenueReportsModule } from './billing-outstanding-revenue-reports/billing-outstanding-revenue-reports.module.ts';
import { BillingTransactionsLedgerModule } from './billing-transactions-ledger/billing-transactions-ledger.module.ts';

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
