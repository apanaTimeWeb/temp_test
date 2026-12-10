// RESPONSIBILITY: Persistence layer for billing-outstanding-revenue-reports (read): parameterized data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminBillingOutstandingRevenueReportsQueryService -> SuperadminBillingOutstandingRevenueReportsReadRepository -> PostgreSQL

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

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(records: readonly OutstandingRevenueBucketRecord[]): void {
    this.records = [...records];
  }

  /**
   * @description Executes listOutstanding operation.
   * @returns Promise resolving to the operation result.
   */
  async listOutstanding(): Promise<readonly OutstandingRevenueBucketRecord[]> {
    return this.records;
  }
}
