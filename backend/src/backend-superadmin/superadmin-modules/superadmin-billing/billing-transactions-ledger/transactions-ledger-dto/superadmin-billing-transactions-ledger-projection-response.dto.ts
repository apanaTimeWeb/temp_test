import type { TransactionsLedgerProjection } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

export class SuperadminBillingTransactionsLedgerProjectionResponseDto {
  declare projection: TransactionsLedgerProjection;
  declare generatedAt: string;
}
