// RESPONSIBILITY: Superadmin module artifact for superadmin-features-overview-plan-entitlement-update-request.dto.ts.
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

export const SuperadminFeaturesOverviewPlanEntitlementUpdateSchema = z
  .object({
    moduleId: z.string().trim().min(1),
    starterPlanAllowed: z.boolean(),
    professionalPlanAllowed: z.boolean(),
    enterprisePlanAllowed: z.boolean(),
  })
  .strict();

export class SuperadminFeaturesOverviewPlanEntitlementUpdateRequestDto {
  @ApiProperty()
  declare moduleId: string;
  @ApiProperty()
  declare starterPlanAllowed: boolean;
  @ApiProperty()
  declare professionalPlanAllowed: boolean;
  @ApiProperty()
  declare enterprisePlanAllowed: boolean;
}
