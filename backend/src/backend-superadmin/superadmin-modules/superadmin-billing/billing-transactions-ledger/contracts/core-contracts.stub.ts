import type { SuperadminPaymentTransactionRecord } from '../transactions-ledger-types/superadmin-billing-transactions-ledger-types.ts';

export interface TransactionsLedgerReadPort {
  listTransactions(): Promise<readonly SuperadminPaymentTransactionRecord[]>;
}
