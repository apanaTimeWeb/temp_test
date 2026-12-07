import type { TransactionsLedgerProjection } from '../transactions-ledger-types/superadmin-billing-transactions-ledger-types.ts';

export class SuperadminBillingTransactionsLedgerProjectionResponseDto {
  declare projection: TransactionsLedgerProjection;
  declare generatedAt: string;
}
