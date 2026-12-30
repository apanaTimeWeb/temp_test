import { z } from 'zod';

/** Runtime Zod schema for a single manager header notification record. */
export const ManagerNavigationNotificationRawItemSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(String),
    title: z.string().optional().default(''),
    message: z.string().optional(),
    body: z.string().optional(),
    description: z.string().optional(),
    createdAt: z.string().optional(),
    time: z.string().optional(),
    category: z.string().optional(),
    priority: z.string().optional(),
    isRead: z.boolean().optional(),
    read: z.boolean().optional(),
    branchName: z.string().optional(),
    branch: z.string().optional(),
  })
  .strip();

/** Runtime Zod schema supporting either array or `{ items: [...] }` envelope data. */
export const ManagerNavigationNotificationsPayloadSchema = z.union([
  z.array(ManagerNavigationNotificationRawItemSchema),
  z
    .object({
      items: z.array(ManagerNavigationNotificationRawItemSchema),
      total: z.number().int().min(0).optional(),
      unreadCount: z.number().int().min(0).optional(),
      page: z.number().int().min(1).optional(),
      limit: z.number().int().min(1).optional(),
    })
    .strict(),
]);

export type ManagerNavigationNotificationRawItem = z.infer<
  typeof ManagerNavigationNotificationRawItemSchema
>;

/** Runtime Zod schema for the authenticated manager header profile response payload. */
export const ManagerNavigationProfilePayloadSchema = z
  .object({
    userName: z.string().optional(),
    userEmail: z.string().optional(),
    libraryName: z.string().optional(),
    branchLabel: z.string().optional(),
    tenantId: z.string().optional(),
    branchId: z.string().nullable().optional(),
    userId: z.string().optional(),
    photoUrl: z.string().nullable().optional(),
  })
  .strip();

export type ManagerNavigationProfilePayload = z.infer<typeof ManagerNavigationProfilePayloadSchema>;

export const ManagerFeatureVisibilitySchema = z.enum(['VISIBLE', 'LOCKED', 'HIDDEN']);
export type ManagerFeatureVisibility = z.infer<typeof ManagerFeatureVisibilitySchema>;

export const ManagerFeatureDecisionSchema = z.object({
  moduleId: z.string().min(1),
  key: z.string().min(1),
  portal: z.literal('MANAGER'),
  parentModuleId: z.string().nullable(),
  isCore: z.boolean(),
  allowed: z.boolean(),
  visibility: ManagerFeatureVisibilitySchema,
  reason: z.string().min(1),
  upgradeAvailable: z.boolean(),
});
export type ManagerFeatureDecision = z.infer<typeof ManagerFeatureDecisionSchema>;

export const ManagerPortalEntitlementsPayloadSchema = z.object({
  portal: z.literal('MANAGER'),
  planTier: z.enum(['Starter', 'Professional', 'Enterprise', 'Custom']),
  subscriptionStatus: z.string().optional(),
  subscriptionExpired: z.boolean().optional(),
  isBillingRecoveryOnly: z.boolean().optional(),
  isGracePeriod: z.boolean().optional(),
  enabledKeys: z.array(z.string()),
  lockedKeys: z.array(z.string()),
  hiddenKeys: z.array(z.string()),
  decisions: z.record(z.string(), ManagerFeatureDecisionSchema),
  resolvedAt: z.string().min(1),
});
export type ManagerPortalEntitlementsPayload = z.infer<
  typeof ManagerPortalEntitlementsPayloadSchema
>;
