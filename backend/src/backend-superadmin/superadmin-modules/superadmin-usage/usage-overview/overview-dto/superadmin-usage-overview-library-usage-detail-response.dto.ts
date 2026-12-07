import type { LibraryUsageRecord } from '../overview-types/superadmin-usage-overview-types.ts';

export class SuperadminUsageOverviewLibraryUsageDetailResponseDto {
  declare library: LibraryUsageRecord;
  declare generatedAt: string;
}
