import type {
  LibraryUsageRecord,
  SystemUsageAggregates,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export class SuperadminUsageOverviewUsageListResponseDto {
  declare items: readonly LibraryUsageRecord[];
  declare total: number;
  declare page: number;
  declare limit: number;
  declare summary: SystemUsageAggregates;
  declare generatedAt: string;
}
