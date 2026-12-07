import { Injectable } from '@nestjs/common';
import type { TransactionsLedgerReadPort } from '../contracts/core-contracts.stub.ts';
import type { SuperadminPaymentTransactionRecord } from '../transactions-ledger-types/superadmin-billing-transactions-ledger-types.ts';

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
