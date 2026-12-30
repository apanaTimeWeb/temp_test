// RESPONSIBILITY: Request/response contract for features-overview (api guard simulation request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminFeaturesOverviewApiGuardSimulationService -> SuperadminFeaturesOverviewApiGuardSimulationRequestDto

import { ApiProperty } from '@nestjs/swagger';

import { z } from 'zod';

export const SuperadminFeaturesOverviewApiGuardSimulationSchema = z
  .object({
    moduleId: z.string().trim().min(1),
    endpoint: z.string().trim().min(1),
    method: z.enum(['GET', 'POST', 'PATCH', 'PUT', 'DELETE']).default('GET'),
    planTier: z.enum(['Starter', 'Professional', 'Enterprise', 'Custom']),
    tenantOverride: z.enum(['Force_Enabled', 'Force_Disabled', 'None']).default('None'),
    subscriptionStatus: z
      .enum(['DRAFT', 'TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED', 'CANCELLED', 'EXPIRED', 'NONE'])
      .default('ACTIVE'),
    subscriptionExpired: z.boolean().default(false),
  })
  .strict();

export class SuperadminFeaturesOverviewApiGuardSimulationRequestDto {
  @ApiProperty()
  declare moduleId: string;
  @ApiProperty()
  declare endpoint: string;
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE' = 'GET';
  @ApiProperty()
  declare planTier: 'Starter' | 'Professional' | 'Enterprise' | 'Custom';
  tenantOverride: 'Force_Enabled' | 'Force_Disabled' | 'None' = 'None';
  subscriptionStatus?: 'DRAFT' | 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'GRACE_PERIOD' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED' | 'NONE';
  subscriptionExpired?: boolean;
}
