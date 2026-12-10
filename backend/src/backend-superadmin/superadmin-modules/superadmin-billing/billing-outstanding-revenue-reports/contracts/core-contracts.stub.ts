// RESPONSIBILITY: Superadmin module artifact for core-contracts.stub.ts.
import type { OutstandingRevenueBucketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

export interface OutstandingRevenueReadPort {
  listOutstanding(): Promise<readonly OutstandingRevenueBucketRecord[]>;
}
