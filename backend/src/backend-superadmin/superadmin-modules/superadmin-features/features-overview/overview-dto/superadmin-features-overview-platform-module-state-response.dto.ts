// RESPONSIBILITY: Request/response contract for features-overview (platform module state response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminFeaturesOverviewPlatformModuleStateQueryService | SuperadminFeaturesOverviewRagMapper | SuperadminFeaturesOverviewResponseMapper -> SuperadminFeaturesOverviewPlatformModuleStateResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type {
  FeaturesOverviewKpiSummary,
  PlatformModuleStateRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

export class SuperadminFeaturesOverviewPlatformModuleStateResponseDto {
  @ApiProperty()
  declare items: readonly PlatformModuleStateRecord[];
  @ApiProperty()
  declare total: number;
  @ApiProperty()
  declare summary: FeaturesOverviewKpiSummary;
  @ApiProperty()
  declare generatedAt: string;
}
