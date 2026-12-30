// RESPONSIBILITY: Zod validation schemas for Superadmin Subscriptions Overview module aligned with backend DTOs.
import { z } from 'zod';

export const SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS = {
  MIN_TENANT_LENGTH: 2,
  MAX_TENANT_LENGTH: 100,
  MAX_EMAIL_LENGTH: 254,
  MAX_PLAN_NAME_LENGTH: 80,
  MAX_GRACE_PERIOD_DAYS: 60,
  MAX_BRANCHES_COUNT: 100,
  MAX_DISCOUNT_PERCENT: 100,
  MAX_COUPON_CODE_LENGTH: 40,
  MAX_REASON_LENGTH: 500,
  MAX_PAGE_LIMIT: 100,
  MAX_BULK_RECIPIENTS: 200,
  MAX_TEMPLATE_KEY_LENGTH: 80,
  MAX_MESSAGE_LENGTH: 1000,
} as const;

export const SUPERADMIN_SUBSCRIPTION_DISPLAY_STATUSES = [
  'Active',
  'Trial',
  'Past Due',
  'Grace Period',
  'Suspended',
  'Cancelled',
  'Expired',
] as const;

export const SUPERADMIN_SUBSCRIPTION_ACTION_SCHEMA = z.object({
  subscriptionId: z.string().trim().min(1, 'Subscription ID is required'),
  plan: z.string().trim().min(1, 'Plan selection is required').max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PLAN_NAME_LENGTH),
  cycle: z.enum(['Monthly', 'Half-Yearly', 'Yearly']),
  mrr: z.coerce.number().min(0, 'MRR must be non-negative'),
  status: z.enum(SUPERADMIN_SUBSCRIPTION_DISPLAY_STATUSES),
  gracePeriodDays: z.coerce.number().int().min(0).max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_GRACE_PERIOD_DAYS),
  autoRenewal: z.boolean(),
  renewalDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format')
    .optional()
    .or(z.literal('')),
  discountPercent: z.coerce.number().min(0).max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_DISCOUNT_PERCENT).optional(),
  reason: z.string().trim().max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_REASON_LENGTH).optional(),
});

export const SUPERADMIN_NEW_SUBSCRIPTION_SCHEMA = z.object({
  libraryId: z.string().uuid('Please select a registered library').optional(),
  planId: z.string().uuid().optional(),
  tenant: z
    .string()
    .trim()
    .min(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MIN_TENANT_LENGTH, 'Please select a registered library')
    .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_TENANT_LENGTH),
  email: z
    .string()
    .trim()
    .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_EMAIL_LENGTH)
    .email('Valid billing email required'),
  plan: z.string().trim().min(1, 'Plan is required').max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PLAN_NAME_LENGTH),
  cycle: z.enum(['Monthly', 'Half-Yearly', 'Yearly']),
  customPrice: z.coerce.number().min(0, 'Price must be non-negative'),
  branchesCount: z.coerce.number().int().min(1).max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_BRANCHES_COUNT),
  isTrial: z.boolean().default(false),
  couponCode: z.string().trim().max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_COUPON_CODE_LENGTH).optional(),
}).superRefine((val, ctx) => {
  if (!val.isTrial && val.customPrice <= 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['customPrice'],
      message: 'Price must be greater than zero for non-trial subscriptions',
    });
  }
});

export type SuperadminSubscriptionActionValues = z.infer<typeof SUPERADMIN_SUBSCRIPTION_ACTION_SCHEMA>;
export type SuperadminNewSubscriptionValues = z.infer<typeof SUPERADMIN_NEW_SUBSCRIPTION_SCHEMA>;
