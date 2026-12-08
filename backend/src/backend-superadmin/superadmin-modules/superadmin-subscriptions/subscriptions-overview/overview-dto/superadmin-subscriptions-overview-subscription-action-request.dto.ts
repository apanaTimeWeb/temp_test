import { z } from 'zod';
import {
  SUPERADMIN_SUBSCRIPTIONS_DISPLAY_STATUSES,
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';

export const SuperadminSubscriptionsOverviewActionRequestSchema = z
  .object({
    subscriptionId: z.string().trim().min(1),
    plan: z.string().trim().min(1).max(80),
    cycle: z.enum(['Monthly', 'Yearly']),
    mrr: z.coerce.number().min(0),
    status: z.enum(SUPERADMIN_SUBSCRIPTIONS_DISPLAY_STATUSES),
    gracePeriodDays: z.coerce
      .number()
      .int()
      .min(0)
      .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_GRACE_PERIOD_DAYS),
    autoRenewal: z.boolean(),
    discountPercent: z.coerce
      .number()
      .min(0)
      .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_DISCOUNT_PERCENT)
      .optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

export type SuperadminSubscriptionsOverviewActionRequestInput = z.infer<
  typeof SuperadminSubscriptionsOverviewActionRequestSchema
>;

export class SuperadminSubscriptionsOverviewSubscriptionActionRequestDto {
  /** Authoritative subscription identifier. */
  declare subscriptionId: string;
  /** Target plan name. */
  declare plan: string;
  /** Target billing cycle (`Monthly` | `Yearly`). */
  declare cycle: 'Monthly' | 'Yearly';
  /** Target MRR amount (>= 0). */
  declare mrr: number;
  /** Target lifecycle display status. */
  declare status: (typeof SUPERADMIN_SUBSCRIPTIONS_DISPLAY_STATUSES)[number];
  /** Grace period days (0..60). */
  declare gracePeriodDays: number;
  /** Auto renewal flag. */
  declare autoRenewal: boolean;
  /** Optional discount percentage (0..100). */
  discountPercent?: number;
  /** Optional audit reason for status/plan transition. */
  reason?: string;
}
