import type { SystemUsageAggregates } from '../overview-types/superadmin-usage-overview-types.ts';

export class SuperadminUsageOverviewSystemUsageSummaryResponseDto {
  declare summary: SystemUsageAggregates;
  declare generatedAt: string;
}
