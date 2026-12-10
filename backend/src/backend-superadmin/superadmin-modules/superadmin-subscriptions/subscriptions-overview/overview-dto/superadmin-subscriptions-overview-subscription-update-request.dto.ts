// RESPONSIBILITY: Superadmin module artifact for superadmin-subscriptions-overview-subscription-update-request.dto.ts.
import { ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';

export const SuperadminSubscriptionsOverviewUpdateRequestSchema = z
  .object({
    plan: z.string().trim().min(1).max(80).optional(),
    cycle: z.enum(['Monthly', 'Yearly']).optional(),
    mrr: z.coerce.number().min(0).optional(),
    gracePeriodDays: z.coerce
      .number()
      .int()
      .min(0)
      .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_GRACE_PERIOD_DAYS)
      .optional(),
    autoRenewal: z.boolean().optional(),
    discountPercent: z.coerce
      .number()
      .min(0)
      .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_DISCOUNT_PERCENT)
      .optional(),
    branchesCount: z.coerce
      .number()
      .int()
      .min(1)
      .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_BRANCHES_COUNT)
      .optional(),
    expectedRevision: z.coerce.number().int().min(0).optional(),
  })
  .strict();

export type SuperadminSubscriptionsOverviewUpdateRequestInput = z.infer<
  typeof SuperadminSubscriptionsOverviewUpdateRequestSchema
>;

export class SuperadminSubscriptionsOverviewSubscriptionUpdateRequestDto {
  @ApiPropertyOptional()
  plan?: string;
  @ApiPropertyOptional()
  cycle?: 'Monthly' | 'Yearly';
  @ApiPropertyOptional()
  mrr?: number;
  @ApiPropertyOptional()
  gracePeriodDays?: number;
  @ApiPropertyOptional()
  autoRenewal?: boolean;
  @ApiPropertyOptional()
  discountPercent?: number;
  @ApiPropertyOptional()
  branchesCount?: number;
  @ApiPropertyOptional()
  expectedRevision?: number;
}
