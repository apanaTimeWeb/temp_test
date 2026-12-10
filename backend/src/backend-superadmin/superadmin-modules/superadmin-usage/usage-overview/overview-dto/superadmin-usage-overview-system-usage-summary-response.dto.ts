// RESPONSIBILITY: Request/response contract for usage-overview (system usage summary response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminUsageOverviewResponseMapper | SuperadminUsageOverviewSystemUsageSummaryQueryService -> SuperadminUsageOverviewSystemUsageSummaryResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type { SystemUsageAggregates } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export class SuperadminUsageOverviewSystemUsageSummaryResponseDto {
  @ApiProperty()
  declare summary: SystemUsageAggregates;
  @ApiProperty()
  declare generatedAt: string;
}
