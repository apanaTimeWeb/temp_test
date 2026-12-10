// RESPONSIBILITY: Framework-free domain rules/models for billing-transactions-ledger (read model).
// FLOW: SuperadminBillingTransactionsLedgerResponseMapper -> superadmin-billing-transactions-ledger-read-model.domain.ts

import type {
  SuperadminPaymentTransactionRecord,
  TransactionsLedgerProjection,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

export function computeTransactionsLedgerProjection(
  items: readonly SuperadminPaymentTransactionRecord[],
): TransactionsLedgerProjection {
  let successCount = 0;
  let failedCount = 0;
  let refundedCount = 0;
  let grossAmount = 0;
  let totalFees = 0;
  let netSettledAmount = 0;

  for (const tx of items) {
    if (tx.status === 'Success') {
      successCount += 1;
      grossAmount += tx.amount;
      totalFees += tx.fee;
      netSettledAmount += tx.netAmount;
    } else if (tx.status === 'Failed') {
      failedCount += 1;
    } else if (tx.status === 'Refunded') {
      refundedCount += 1;
    }
  }

  return Object.freeze({
    totalTransactions: items.length,
    successCount,
    failedCount,
    refundedCount,
    grossAmount: Math.round(grossAmount * 100) / 100,
    totalFees: Math.round(totalFees * 100) / 100,
    netSettledAmount: Math.round(netSettledAmount * 100) / 100,
    items,
  });
}
