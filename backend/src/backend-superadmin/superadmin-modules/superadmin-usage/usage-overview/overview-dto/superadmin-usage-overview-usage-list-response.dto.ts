import type {
  LibraryUsageRecord,
  SystemUsageAggregates,
} from '../overview-types/superadmin-usage-overview-types.ts';

export class SuperadminUsageOverviewUsageListResponseDto {
  declare items: readonly LibraryUsageRecord[];
  declare total: number;
  declare page: number;
  declare limit: number;
  declare summary: SystemUsageAggregates;
  declare generatedAt: string;
}
