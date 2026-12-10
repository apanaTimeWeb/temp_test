// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-transactions-ledger-projection-response.dto.ts.
import { ApiProperty } from '@nestjs/swagger';
import type { TransactionsLedgerProjection } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

export class SuperadminBillingTransactionsLedgerProjectionResponseDto {
  @ApiProperty()
  declare projection: TransactionsLedgerProjection;
  @ApiProperty()
  declare generatedAt: string;
}
