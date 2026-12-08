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
  declare moduleId: string;
  declare level: (typeof SUPERADMIN_GOVERNANCE_LEVELS)[number];
  declare enabled: boolean;
}
