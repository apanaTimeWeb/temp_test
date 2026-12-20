// RESPONSIBILITY: Ambient host-contract stubs for offline compilation/tests of billing-transactions-ledger (Rule 0A.2 item 7).
// FLOW: billing-transactions-ledger tests/harness -> core-contracts.stub.ts -> in-memory idempotency/audit/outbox ports

import type {
  SuperadminPaymentTransactionRecord,
  TransactionsLedgerQueryFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

export interface TransactionsLedgerReadPort {
  listTransactions(
    filter?: TransactionsLedgerQueryFilter,
  ): Promise<readonly SuperadminPaymentTransactionRecord[]>;
}
