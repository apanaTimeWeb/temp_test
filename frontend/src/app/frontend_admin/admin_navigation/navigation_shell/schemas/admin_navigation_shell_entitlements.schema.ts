// RESPONSIBILITY: Zod contract schema for GET /api/v1/admin/navigation/entitlements payload (strict parity with backend Phase 3).
import { z } from 'zod';

export const AdminFeatureVisibilitySchema = z.enum(['VISIBLE', 'LOCKED', 'HIDDEN']);
export type AdminFeatureVisibility = z.infer<typeof AdminFeatureVisibilitySchema>;

export const AdminFeatureDecisionSchema = z.object({
  moduleId: z.string().min(1),
  key: z.string().min(1),
  portal: z.literal('ADMIN'),
  parentModuleId: z.string().nullable(),
  isCore: z.boolean(),
  allowed: z.boolean(),
  visibility: AdminFeatureVisibilitySchema,
  reason: z.string().min(1),
  upgradeAvailable: z.boolean(),
});
export type AdminFeatureDecision = z.infer<typeof AdminFeatureDecisionSchema>;

export const AdminPortalEntitlementsPayloadSchema = z.object({
  portal: z.literal('ADMIN'),
  planTier: z.enum(['Starter', 'Professional', 'Enterprise', 'Custom']),
  subscriptionStatus: z.string().optional(),
  subscriptionExpired: z.boolean().optional(),
  isBillingRecoveryOnly: z.boolean().optional(),
  isGracePeriod: z.boolean().optional(),
  enabledKeys: z.array(z.string()),
  lockedKeys: z.array(z.string()),
  hiddenKeys: z.array(z.string()),
  decisions: z.record(z.string(), AdminFeatureDecisionSchema),
  resolvedAt: z.string().min(1),
});
export type AdminPortalEntitlementsPayload = z.infer<typeof AdminPortalEntitlementsPayloadSchema>;
