import type { LibraryUsageRecord } from '../overview-types/superadmin-usage-overview-types.ts';

export interface UsageOverviewReadPort {
  listAll(): Promise<readonly LibraryUsageRecord[]>;
  findById(libraryId: string): Promise<LibraryUsageRecord | null>;
}
