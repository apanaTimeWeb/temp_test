// RESPONSIBILITY: Pure mapping for billing-transactions-ledger (response); no I/O, no framework state (Rule 89).
// FLOW: SuperadminBillingTransactionsLedgerQueryService -> SuperadminBillingTransactionsLedgerResponseMapper -> mapped output

import { Injectable } from '@nestjs/common';

import { computeTransactionsLedgerProjection } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-domain/superadmin-billing-transactions-ledger-read-model.domain.js';

import type { SuperadminBillingTransactionsLedgerProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-dto/superadmin-billing-transactions-ledger-projection-response.dto.js';
import type { SuperadminPaymentTransactionRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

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
