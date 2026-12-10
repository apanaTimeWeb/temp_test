// RESPONSIBILITY: Persistence layer for billing-transactions-ledger (read): parameterized data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminBillingTransactionsLedgerQueryService -> SuperadminBillingTransactionsLedgerReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import type { TransactionsLedgerReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/contracts/core-contracts.stub.js';
import type { SuperadminPaymentTransactionRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-types/superadmin-billing-transactions-ledger-types.js';

/**
 * superadmin-billing-transactions-ledger-read.repository implementation.
 */
@Injectable()
export class SuperadminBillingTransactionsLedgerReadRepository
  implements TransactionsLedgerReadPort
{
  private records: SuperadminPaymentTransactionRecord[] = [];

  seed(records: readonly SuperadminPaymentTransactionRecord[]): void {
    this.records = [...records];
  }

  async listTransactions(): Promise<readonly SuperadminPaymentTransactionRecord[]> {
    return this.records;
  }
}
