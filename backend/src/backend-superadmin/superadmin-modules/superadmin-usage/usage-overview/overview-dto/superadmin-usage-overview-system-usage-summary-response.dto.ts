// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-overview-system-usage-summary-response.dto.ts.
import { ApiProperty } from '@nestjs/swagger';
import type { SystemUsageAggregates } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export class SuperadminUsageOverviewSystemUsageSummaryResponseDto {
  @ApiProperty()
  declare summary: SystemUsageAggregates;
  @ApiProperty()
  declare generatedAt: string;
}
