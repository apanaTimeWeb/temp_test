// RESPONSIBILITY: Request/response contract for subscriptions-active-subscribers (filter); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService -> SuperadminSubscriptionsActiveSubscribersFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import {
  SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS,
  SUPERADMIN_ACTIVE_SUBSCRIBER_PAYMENT_STATUSES,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';

export const SuperadminActiveSubscribersFilterSchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum([...SUPERADMIN_ACTIVE_SUBSCRIBER_PAYMENT_STATUSES, 'ALL']).optional(),
  plan: z.string().trim().max(80).optional(),
  cycle: z.enum(['Monthly', 'Yearly', 'ALL']).optional(),
  page: z.coerce.number().int().min(1).default(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_LIMIT)
    .default(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.DEFAULT_LIMIT),
  format: z.enum(['json', 'rag']).optional(),
});

export type SuperadminActiveSubscribersFilterInput = z.infer<
  typeof SuperadminActiveSubscribersFilterSchema
>;

export class SuperadminSubscriptionsActiveSubscribersFilterDto {
  @ApiPropertyOptional()
  search?: string;
  @ApiPropertyOptional()
  status?: 'Paid' | 'Due Soon' | 'Overdue' | 'ALL';
  @ApiPropertyOptional()
  plan?: string;
  @ApiPropertyOptional()
  cycle?: 'Monthly' | 'Yearly' | 'ALL';
  page = SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.DEFAULT_PAGE;
  limit = SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.DEFAULT_LIMIT;
  @ApiPropertyOptional()
  format?: 'json' | 'rag';
}
