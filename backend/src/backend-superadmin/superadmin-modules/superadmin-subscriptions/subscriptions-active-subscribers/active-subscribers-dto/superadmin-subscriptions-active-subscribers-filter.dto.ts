// RESPONSIBILITY: Request/response contract for subscriptions-active-subscribers (filter); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: QueryController -> QueryService -> SuperadminActiveSubscribersFilterSchema / DTO

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { z } from 'zod';

import {
  SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS,
  SUPERADMIN_ACTIVE_SUBSCRIBER_PAYMENT_STATUSES,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';

export const SuperadminActiveSubscribersFilterSchema = z.object({
  search: z.string().trim().max(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_SEARCH_LENGTH).optional(),
  status: z.enum([...SUPERADMIN_ACTIVE_SUBSCRIBER_PAYMENT_STATUSES, 'ALL']).optional(),
  plan: z.string().trim().max(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_PLAN_LENGTH).optional(),
  cycle: z.enum(['Monthly', 'Yearly', 'ALL']).optional(),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_PAGE)
    .default(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.DEFAULT_PAGE),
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
  @ApiPropertyOptional({ maxLength: SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: [...SUPERADMIN_ACTIVE_SUBSCRIBER_PAYMENT_STATUSES, 'ALL'] })
  @IsOptional()
  @IsIn([...SUPERADMIN_ACTIVE_SUBSCRIBER_PAYMENT_STATUSES, 'ALL'])
  status?: 'Paid' | 'Due Soon' | 'Overdue' | 'ALL';

  @ApiPropertyOptional({ maxLength: SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_PLAN_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_PLAN_LENGTH)
  plan?: string;

  @ApiPropertyOptional({ enum: ['Monthly', 'Yearly', 'ALL'] })
  @IsOptional()
  @IsIn(['Monthly', 'Yearly', 'ALL'])
  cycle?: 'Monthly' | 'Yearly' | 'ALL';

  @ApiPropertyOptional({
    minimum: 1,
    maximum: SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_PAGE,
    default: SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.DEFAULT_PAGE,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_PAGE)
  page: number = SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_LIMIT,
    default: SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.DEFAULT_LIMIT,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.MAX_LIMIT)
  limit: number = SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
