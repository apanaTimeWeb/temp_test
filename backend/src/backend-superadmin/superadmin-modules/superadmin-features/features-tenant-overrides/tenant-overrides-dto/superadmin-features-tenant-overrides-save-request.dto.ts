import { z } from 'zod';

export const SuperadminTenantModuleOverrideSaveSchema = z
  .object({
    tenantId: z.string().trim().min(1),
    tenantName: z.string().trim().min(1),
    branchId: z.string().trim().optional(),
    branchName: z.string().trim().optional(),
    moduleId: z.string().trim().min(1),
    moduleName: z.string().trim().min(1),
    overrideStatus: z.enum(['Force_Enabled', 'Force_Disabled']),
    reason: z.string().trim().min(3).max(200),
    expiresAt: z.string().optional(),
  })
  .strict();

export class SuperadminFeaturesTenantOverridesSaveRequestDto {
  declare tenantId: string;
  declare tenantName: string;
  branchId?: string;
  branchName?: string;
  declare moduleId: string;
  declare moduleName: string;
  declare overrideStatus: 'Force_Enabled' | 'Force_Disabled';
  declare reason: string;
  expiresAt?: string;
}
