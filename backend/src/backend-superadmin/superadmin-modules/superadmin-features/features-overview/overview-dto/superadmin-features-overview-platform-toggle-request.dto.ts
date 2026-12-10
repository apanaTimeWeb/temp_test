// RESPONSIBILITY: Request/response contract for features-overview (platform toggle request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminFeaturesOverviewPlatformToggleService -> SuperadminFeaturesOverviewPlatformToggleRequestDto

import { ApiProperty } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_GOVERNANCE_LEVELS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';

export const SuperadminFeaturesOverviewPlatformToggleSchema = z
  .object({
    moduleId: z.string().trim().min(1),
    level: z.enum(SUPERADMIN_GOVERNANCE_LEVELS),
    enabled: z.boolean(),
  })
  .strict();

export class SuperadminFeaturesOverviewPlatformToggleRequestDto {
  @ApiProperty()
  declare moduleId: string;
  @ApiProperty()
  declare level: (typeof SUPERADMIN_GOVERNANCE_LEVELS)[number];
  @ApiProperty()
  declare enabled: boolean;
}
