import { Injectable } from '@nestjs/common';
import { computeTransactionsLedgerProjection } from '../transactions-ledger-domain/superadmin-billing-transactions-ledger-read-model.domain.ts';
import type { SuperadminBillingTransactionsLedgerProjectionResponseDto } from '../transactions-ledger-dto/superadmin-billing-transactions-ledger-projection-response.dto.ts';
import type { SuperadminPaymentTransactionRecord } from '../transactions-ledger-types/superadmin-billing-transactions-ledger-types.ts';

@Injectable()
export class SuperadminBillingTransactionsLedgerResponseMapper {
  toProjectionResponse(
    items: readonly SuperadminPaymentTransactionRecord[],
  ): SuperadminBillingTransactionsLedgerProjectionResponseDto {
    return {
      projection: computeTransactionsLedgerProjection(items),
      generatedAt: new Date().toISOString(),
    };
  }
}
