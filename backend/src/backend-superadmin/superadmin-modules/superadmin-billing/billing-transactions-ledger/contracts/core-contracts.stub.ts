// RESPONSIBILITY: Superadmin module artifact for core-contracts.stub.ts.
import type { SuperadminPaymentTransactionRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

export interface TransactionsLedgerReadPort {
  listTransactions(): Promise<readonly SuperadminPaymentTransactionRecord[]>;
}
