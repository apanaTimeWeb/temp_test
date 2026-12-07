import { Injectable } from '@nestjs/common';
import type { OutstandingRevenueReadPort } from '../contracts/core-contracts.stub.ts';
import type { OutstandingRevenueBucketRecord } from '../outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.ts';

@Injectable()
export class SuperadminBillingOutstandingRevenueReportsReadRepository
  implements OutstandingRevenueReadPort
{
  private records: OutstandingRevenueBucketRecord[] = [];

  seed(records: readonly OutstandingRevenueBucketRecord[]): void {
    this.records = [...records];
  }

  async listOutstanding(): Promise<readonly OutstandingRevenueBucketRecord[]> {
    return this.records;
  }
}
