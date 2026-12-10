// RESPONSIBILITY: Request/response contract for billing-transactions-ledger (projection response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminBillingTransactionsLedgerQueryService | SuperadminBillingTransactionsLedgerResponseMapper -> SuperadminBillingTransactionsLedgerProjectionResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type { TransactionsLedgerProjection } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

export class SuperadminBillingTransactionsLedgerProjectionResponseDto {
  @ApiProperty()
  declare projection: TransactionsLedgerProjection;
  @ApiProperty()
  declare generatedAt: string;
}
