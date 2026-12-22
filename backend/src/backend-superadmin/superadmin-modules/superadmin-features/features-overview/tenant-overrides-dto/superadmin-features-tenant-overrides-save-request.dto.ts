// RESPONSIBILITY: Request/response contract for features-tenant-overrides (save request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminFeaturesTenantOverridesQueryService -> SuperadminFeaturesTenantOverridesSaveRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

export const SuperadminTenantModuleOverrideSaveSchema = z
  .object({
    tenantId: z.string().trim().min(1),
    tenantName: z.string().trim().min(1),
    branchId: z.string().trim().optional(),
    branchName: z.string().trim().optional(),
    portalScope: z.enum(['ADMIN', 'MANAGER', 'BOTH']).optional(),
    moduleId: z.string().trim().min(1),
    moduleName: z.string().trim().min(1),
    overrideStatus: z.enum(['Force_Enabled', 'Force_Disabled']),
    reason: z.string().trim().min(3).max(200),
    expiresAt: z.string().optional(),
  })
  .strict();

export class SuperadminFeaturesTenantOverridesSaveRequestDto {
  @ApiProperty()
  declare tenantId: string;
  @ApiProperty()
  declare tenantName: string;
  @ApiPropertyOptional()
  branchId?: string;
  @ApiPropertyOptional()
  branchName?: string;
  @ApiPropertyOptional({ enum: ['ADMIN', 'MANAGER', 'BOTH'] })
  portalScope?: 'ADMIN' | 'MANAGER' | 'BOTH';
  @ApiProperty()
  declare moduleId: string;
  @ApiProperty()
  declare moduleName: string;
  @ApiProperty()
  declare overrideStatus: 'Force_Enabled' | 'Force_Disabled';
  @ApiProperty()
  declare reason: string;
  @ApiPropertyOptional()
  expiresAt?: string;
}
