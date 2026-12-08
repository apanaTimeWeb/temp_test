import type { SystemUsageAggregates } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export class SuperadminUsageOverviewSystemUsageSummaryResponseDto {
  declare summary: SystemUsageAggregates;
  declare generatedAt: string;
}
