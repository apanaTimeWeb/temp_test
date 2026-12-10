// RESPONSIBILITY: Superadmin module artifact for superadmin-features-overview-platform-toggle-request.dto.ts.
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
