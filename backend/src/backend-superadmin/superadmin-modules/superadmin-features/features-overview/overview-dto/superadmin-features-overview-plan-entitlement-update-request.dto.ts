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
  declare moduleId: string;
  declare starterPlanAllowed: boolean;
  declare professionalPlanAllowed: boolean;
  declare enterprisePlanAllowed: boolean;
}
