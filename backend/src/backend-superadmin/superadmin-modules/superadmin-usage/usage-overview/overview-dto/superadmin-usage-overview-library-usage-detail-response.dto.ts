// RESPONSIBILITY: Request/response contract for usage-overview (library usage detail response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminUsageOverviewLibraryUsageDetailQueryService | SuperadminUsageOverviewResponseMapper -> SuperadminUsageOverviewLibraryUsageDetailResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type { LibraryUsageRecord } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export class SuperadminUsageOverviewLibraryUsageDetailResponseDto {
  @ApiProperty()
  declare library: LibraryUsageRecord;
  @ApiProperty()
  declare generatedAt: string;
}
