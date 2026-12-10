// RESPONSIBILITY: Ambient host-contract stubs for offline compilation/tests of billing-outstanding-revenue-reports (Rule 0A.2 item 7).
// FLOW: billing-outstanding-revenue-reports tests/harness -> core-contracts.stub.ts -> in-memory idempotency/audit/outbox ports

import type { OutstandingRevenueBucketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

export interface OutstandingRevenueReadPort {
  listOutstanding(): Promise<readonly OutstandingRevenueBucketRecord[]>;
}
