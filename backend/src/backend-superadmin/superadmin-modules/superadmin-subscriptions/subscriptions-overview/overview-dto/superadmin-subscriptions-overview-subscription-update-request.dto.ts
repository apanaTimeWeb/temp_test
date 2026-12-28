// RESPONSIBILITY: Request/response contract for subscriptions-overview (subscription update request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: CommandController -> UpdateService -> SuperadminSubscriptionsOverviewUpdateRequestSchema / DTO

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { z } from 'zod';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';

export const SuperadminSubscriptionsOverviewUpdateRequestSchema = z
  .object({
    plan: z.string().trim().min(1).max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PLAN_LENGTH).optional(),
    cycle: z.enum(['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly']).optional(),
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
  @ApiPropertyOptional({ maxLength: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PLAN_LENGTH })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PLAN_LENGTH)
  plan?: string;

  @ApiPropertyOptional({ enum: ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'] })
  @IsOptional()
  @IsIn(['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'])
  cycle?: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Yearly';

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  mrr?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_GRACE_PERIOD_DAYS })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_GRACE_PERIOD_DAYS)
  gracePeriodDays?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoRenewal?: boolean;

  @ApiPropertyOptional({ minimum: 0, maximum: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_DISCOUNT_PERCENT })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_DISCOUNT_PERCENT)
  discountPercent?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_BRANCHES_COUNT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_BRANCHES_COUNT)
  branchesCount?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  expectedRevision?: number;
}
