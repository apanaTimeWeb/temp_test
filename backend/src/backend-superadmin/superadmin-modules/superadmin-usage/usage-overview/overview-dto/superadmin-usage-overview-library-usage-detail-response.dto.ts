import type { LibraryUsageRecord } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export class SuperadminUsageOverviewLibraryUsageDetailResponseDto {
  declare library: LibraryUsageRecord;
  declare generatedAt: string;
}
