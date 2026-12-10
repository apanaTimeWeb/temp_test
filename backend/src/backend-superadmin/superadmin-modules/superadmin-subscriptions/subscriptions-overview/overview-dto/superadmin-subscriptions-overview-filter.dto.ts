// RESPONSIBILITY: Request/response contract for subscriptions-overview (filter); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminSubscriptionsOverviewSubscriptionListQueryService -> SuperadminSubscriptionsOverviewFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';

export const SuperadminSubscriptionsOverviewFilterSchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.string().trim().max(40).optional(),
  cycle: z.enum(['Monthly', 'Yearly', 'MONTHLY', 'HALF_YEARLY', 'YEARLY', 'ALL']).optional(),
  plan: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_LIMIT)
    .default(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.DEFAULT_LIMIT),
  format: z.enum(['json', 'rag']).optional(),
});

export type SuperadminSubscriptionsOverviewFilterInput = z.infer<
  typeof SuperadminSubscriptionsOverviewFilterSchema
>;

export class SuperadminSubscriptionsOverviewFilterDto {
  /** Search term matching library name, plan name, or subscription id. */
  @ApiPropertyOptional()
  search?: string;
  /** Filter by lifecycle or display status. */
  @ApiPropertyOptional()
  status?: string;
  /** Filter by billing cycle. */
  @ApiPropertyOptional()
  cycle?: 'Monthly' | 'Yearly' | 'MONTHLY' | 'HALF_YEARLY' | 'YEARLY' | 'ALL';
  /** Filter by plan name or plan id. */
  @ApiPropertyOptional()
  plan?: string;
  /** 1-based page number. */
  page = SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.DEFAULT_PAGE;
  /** Page size (max 100). */
  limit = SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.DEFAULT_LIMIT;
  /** Optional output format (`json` | `rag`). */
  @ApiPropertyOptional()
  format?: 'json' | 'rag';
}
