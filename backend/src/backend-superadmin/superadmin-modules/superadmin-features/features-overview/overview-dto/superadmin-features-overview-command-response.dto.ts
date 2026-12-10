// RESPONSIBILITY: Request/response contract for features-overview (command response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminFeaturesOverviewPlanEntitlementUpdateService | SuperadminFeaturesOverviewPlatformToggleService | SuperadminFeaturesOverviewResponseMapper -> SuperadminFeaturesOverviewCommandResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type { PlatformModuleStateRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

export class SuperadminFeaturesOverviewCommandResponseDto {
  @ApiProperty()
  declare success: boolean;
  @ApiProperty()
  declare operation: string;
  @ApiProperty()
  declare moduleState: PlatformModuleStateRecord;
  @ApiProperty()
  declare eventType: string;
  @ApiProperty()
  declare occurredAt: string;
}
