import { z } from 'zod';

export const SuperadminFeaturesOverviewApiGuardSimulationSchema = z
  .object({
    moduleId: z.string().trim().min(1),
    endpoint: z.string().trim().min(1),
    method: z.enum(['GET', 'POST', 'PATCH', 'PUT', 'DELETE']).default('GET'),
    planTier: z.enum(['Starter', 'Professional', 'Enterprise']),
    tenantOverride: z.enum(['Force_Enabled', 'Force_Disabled', 'None']).default('None'),
  })
  .strict();

export class SuperadminFeaturesOverviewApiGuardSimulationRequestDto {
  declare moduleId: string;
  declare endpoint: string;
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE' = 'GET';
  declare planTier: 'Starter' | 'Professional' | 'Enterprise';
  tenantOverride: 'Force_Enabled' | 'Force_Disabled' | 'None' = 'None';
}
