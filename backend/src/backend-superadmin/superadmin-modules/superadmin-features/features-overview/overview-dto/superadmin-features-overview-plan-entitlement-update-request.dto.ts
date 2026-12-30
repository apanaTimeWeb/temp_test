// RESPONSIBILITY: Request/response contract for features-overview (plan entitlement update request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminFeaturesOverviewPlanEntitlementUpdateService -> SuperadminFeaturesOverviewPlanEntitlementUpdateRequestDto

import { ApiProperty } from '@nestjs/swagger';

import { z } from 'zod';

export const SuperadminFeaturesOverviewPlanEntitlementUpdateSchema = z
  .object({
    moduleId: z.string().trim().min(1),
    starterPlanAllowed: z.boolean(),
    professionalPlanAllowed: z.boolean(),
    enterprisePlanAllowed: z.boolean(),
    customPlanAllowed: z.boolean().optional(),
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
  @ApiProperty({ required: false })
  declare customPlanAllowed?: boolean;
}
