// RESPONSIBILITY: Superadmin PostgreSQL repository for superadmin-billing-outstanding-revenue-reports-read.repository.
// FLOW: Service -> Repository -> Database
import { Injectable } from '@nestjs/common';
import type { OutstandingRevenueReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/contracts/core-contracts.stub.js';
import type { OutstandingRevenueBucketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

/**
 * superadmin-billing-outstanding-revenue-reports-read.repository implementation.
 */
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
