// RESPONSIBILITY: Zod validation schemas for Superadmin Feature & Module Control (forms and API boundary responses).
import { z } from 'zod';

export const TENANT_MODULE_OVERRIDE_SCHEMA = z.object({
  tenantId: z.string().min(1, 'Tenant is required'),
  tenantName: z.string().min(1, 'Tenant name is required'),
  branchId: z.string().optional(),
  branchName: z.string().optional(),
  portalScope: z.enum(['ADMIN', 'MANAGER', 'BOTH']).optional(),
  moduleId: z.string().min(1, 'Module is required'),
  moduleName: z.string().min(1, 'Module name is required'),
  overrideStatus: z.enum(['Force_Enabled', 'Force_Disabled']),
  reason: z.string().trim().min(3, 'Audit reason is required (min 3 chars)').max(200),
  expiresAt: z.string().optional(),
});

export const PLATFORM_MODULE_TOGGLE_SCHEMA = z.object({
  moduleId: z.string().min(1),
  level: z.enum(['platform_default', 'starter', 'professional', 'enterprise', 'custom']),
  enabled: z.boolean(),
});

export const PlatformModuleStateResponseSchema = z.object({
  moduleId: z.string().min(1),
  portalScope: z.enum(['ADMIN', 'MANAGER', 'BOTH']).optional(),
  parentModuleId: z.string().nullable().optional(),
  isCore: z.boolean().optional(),
  platformDefault: z.boolean(),
  starterPlanAllowed: z.boolean(),
  professionalPlanAllowed: z.boolean(),
  enterprisePlanAllowed: z.boolean(),
  customPlanAllowed: z.boolean().optional(),
  isPersisted: z.boolean().optional(),
});

export const TenantModuleOverrideResponseSchema = z.object({
  id: z.string().min(1),
  tenantId: z.string().min(1),
  tenantName: z.string().min(1),
  branchId: z.string().optional(),
  branchName: z.string().optional(),
  portalScope: z.enum(['ADMIN', 'MANAGER', 'BOTH']).optional(),
  moduleId: z.string().min(1),
  moduleName: z.string().min(1),
  overrideStatus: z.enum(['Force_Enabled', 'Force_Disabled']),
  reason: z.string(),
  expiresAt: z.string().optional(),
  updatedAt: z.string().min(1),
  updatedBy: z.string().min(1),
});

function normalizeTenantPlanTier(val: unknown): 'Starter' | 'Professional' | 'Enterprise' | 'Custom' {
  const upper = String(val ?? '').trim().toUpperCase();
  if (upper === 'CUSTOM' || upper.includes('CUSTOM')) return 'Custom';
  if (upper === 'ENTERPRISE' || upper.includes('ENTERPRISE')) return 'Enterprise';
  if (upper === 'PROFESSIONAL' || upper === 'PRO' || upper.includes('PROFESSIONAL') || /\bPRO\b/.test(upper)) {
    return 'Professional';
  }
  return 'Starter';
}

export const FeatureTenantOptionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  code: z.string().default(''),
  planTier: z.preprocess(normalizeTenantPlanTier, z.enum(['Starter', 'Professional', 'Enterprise', 'Custom'])),
  branches: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      code: z.string().default(''),
    }),
  ).default([]),
});

export const DeleteOverrideResultSchema = z.object({
  id: z.string().min(1),
  deleted: z.boolean().optional(),
});

export const ApiDenialSimulationResultSchema = z.object({
  endpoint: z.string(),
  method: z.string(),
  allowed: z.boolean(),
  httpStatus: z.coerce.number().int(),
  evaluatedHierarchy: z.object({
    platformDefault: z.boolean(),
    planEntitled: z.boolean(),
    tenantOverride: z.string().nullable(),
  }),
  reason: z.string(),
});

export type TenantModuleOverrideFormValues = z.infer<typeof TENANT_MODULE_OVERRIDE_SCHEMA>;
export type PlatformModuleToggleValues = z.infer<typeof PLATFORM_MODULE_TOGGLE_SCHEMA>;
