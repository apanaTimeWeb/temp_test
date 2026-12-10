// RESPONSIBILITY: Superadmin module artifact for core-contracts.stub.ts.
import type { LibraryUsageRecord } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export interface UsageOverviewReadPort {
  listAll(): Promise<readonly LibraryUsageRecord[]>;
  findById(libraryId: string): Promise<LibraryUsageRecord | null>;
}
