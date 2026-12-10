// RESPONSIBILITY: Request/response contract for subscriptions-overview (subscription create request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminSubscriptionsOverviewSubscriptionCreateService -> SuperadminSubscriptionsOverviewSubscriptionCreateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';

export const SuperadminSubscriptionsOverviewCreateRequestSchema = z
  .object({
    tenant: z
      .string()
      .trim()
      .min(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MIN_TENANT_LENGTH)
      .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_TENANT_LENGTH),
    email: z.string().trim().email(),
    plan: z.string().trim().min(1).max(80),
    cycle: z.enum(['Monthly', 'Yearly']),
    customPrice: z.coerce.number().min(0),
    branchesCount: z.coerce
      .number()
      .int()
      .min(1)
      .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_BRANCHES_COUNT),
    isTrial: z.boolean().default(false),
    couponCode: z
      .string()
      .trim()
      .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_COUPON_CODE_LENGTH)
      .optional(),
    libraryId: z.string().uuid().optional(),
    planId: z.string().uuid().optional(),
    startsAt: z.string().datetime().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
  })
  .strict();

export type SuperadminSubscriptionsOverviewCreateRequestInput = z.infer<
  typeof SuperadminSubscriptionsOverviewCreateRequestSchema
>;

export class SuperadminSubscriptionsOverviewSubscriptionCreateRequestDto {
  /** Library/tenant display name (2..100 chars). */
  @ApiProperty()
  declare tenant: string;
  /** Billing contact email for the new subscription. */
  @ApiProperty()
  declare email: string;
  /** Plan name or catalog identifier. */
  @ApiProperty()
  declare plan: string;
  /** Billing cycle (`Monthly` | `Yearly`). */
  @ApiProperty()
  declare cycle: 'Monthly' | 'Yearly';
  /** Custom or catalog recurring price (>= 0). */
  @ApiProperty()
  declare customPrice: number;
  /** Initial branch quota (1..100). */
  @ApiProperty()
  declare branchesCount: number;
  /** Whether the subscription starts in trial mode. */
  @ApiProperty()
  declare isTrial: boolean;
  /** Optional promotion coupon code (max 20 chars). */
  @ApiPropertyOptional()
  couponCode?: string;
  /** Optional authoritative library UUID. */
  @ApiPropertyOptional()
  libraryId?: string;
  /** Optional authoritative plan UUID. */
  @ApiPropertyOptional()
  planId?: string;
  /** Optional ISO-8601 start instant. */
  @ApiPropertyOptional()
  startsAt?: string;
  /** Optional ISO-8601 expiry instant. */
  @ApiPropertyOptional()
  expiresAt?: string | null;
}
