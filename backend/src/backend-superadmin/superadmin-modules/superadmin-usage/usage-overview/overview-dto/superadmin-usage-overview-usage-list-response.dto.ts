// RESPONSIBILITY: Request/response contract for usage-overview (usage list response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminUsageOverviewRagMapper | SuperadminUsageOverviewResponseMapper | SuperadminUsageOverviewUsageListQueryService -> SuperadminUsageOverviewUsageListResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type {
  LibraryUsageRecord,
  SystemUsageAggregates,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export class SuperadminUsageOverviewUsageListResponseDto {
  @ApiProperty()
  declare items: readonly LibraryUsageRecord[];
  @ApiProperty()
  declare total: number;
  @ApiProperty()
  declare page: number;
  @ApiProperty()
  declare limit: number;
  @ApiProperty()
  declare summary: SystemUsageAggregates;
  @ApiProperty()
  declare generatedAt: string;
}
