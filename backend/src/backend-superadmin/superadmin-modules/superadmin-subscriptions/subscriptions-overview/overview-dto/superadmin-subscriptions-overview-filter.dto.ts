// RESPONSIBILITY: Request/response contract for subscriptions-overview (filter); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: QueryController -> ListQueryService -> SuperadminSubscriptionsOverviewFilterSchema / DTO

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { z } from 'zod';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';

const CYCLE_FILTERS = ['Monthly', 'Quarterly', 'Half-Yearly', 'Half Yearly', 'Yearly', 'MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY', 'ALL'] as const;

export const SuperadminSubscriptionsOverviewFilterSchema = z.object({
  search: z.string().trim().max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_SEARCH_LENGTH).optional(),
  status: z.string().trim().max(40).optional(),
  cycle: z.enum(CYCLE_FILTERS).optional(),
  plan: z.string().trim().max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PLAN_LENGTH).optional(),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PAGE)
    .default(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_LIMIT)
    .default(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.DEFAULT_LIMIT),
  format: z.enum(['json', 'rag']).optional(),
}).strict();

export type SuperadminSubscriptionsOverviewFilterInput = z.infer<
  typeof SuperadminSubscriptionsOverviewFilterSchema
>;

export class SuperadminSubscriptionsOverviewFilterDto {
  @ApiPropertyOptional({ maxLength: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  status?: string;

  @ApiPropertyOptional({ enum: CYCLE_FILTERS })
  @IsOptional()
  @IsIn(CYCLE_FILTERS)
  cycle?: (typeof CYCLE_FILTERS)[number];

  @ApiPropertyOptional({ maxLength: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PLAN_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PLAN_LENGTH)
  plan?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PAGE, default: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PAGE)
  page: number = SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({ minimum: 1, maximum: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_LIMIT, default: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.DEFAULT_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_LIMIT)
  limit: number = SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
