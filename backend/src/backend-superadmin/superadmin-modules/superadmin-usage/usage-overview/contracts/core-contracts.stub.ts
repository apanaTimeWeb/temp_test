// RESPONSIBILITY: Ambient host-contract stubs for offline compilation/tests of usage-overview (Rule 0A.2 item 7).
// FLOW: usage-overview tests/harness -> core-contracts.stub.ts -> in-memory idempotency/audit/outbox ports

import type { LibraryUsageRecord } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export interface UsageOverviewReadPort {
  listAll(): Promise<readonly LibraryUsageRecord[]>;
  findById(libraryId: string): Promise<LibraryUsageRecord | null>;
}
