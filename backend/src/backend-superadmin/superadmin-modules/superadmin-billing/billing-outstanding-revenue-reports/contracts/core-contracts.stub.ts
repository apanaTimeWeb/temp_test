import type { OutstandingRevenueBucketRecord } from '../outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.ts';

export interface OutstandingRevenueReadPort {
  listOutstanding(): Promise<readonly OutstandingRevenueBucketRecord[]>;
}
