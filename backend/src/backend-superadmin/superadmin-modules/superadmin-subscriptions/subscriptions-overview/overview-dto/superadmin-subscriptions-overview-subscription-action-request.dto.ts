// RESPONSIBILITY: Request/response contract for subscriptions-overview (subscription action request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: CommandController -> ActionService -> SuperadminSubscriptionsOverviewActionRequestSchema / DTO

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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

import {
  SUPERADMIN_SUBSCRIPTIONS_DISPLAY_STATUSES,
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';

export const SuperadminSubscriptionsOverviewActionRequestSchema = z
  .object({
    subscriptionId: z.string().trim().min(1),
    plan: z.string().trim().min(1).max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PLAN_LENGTH),
    cycle: z.enum(['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly']),
    mrr: z.coerce.number().min(0),
    status: z.enum(SUPERADMIN_SUBSCRIPTIONS_DISPLAY_STATUSES),
    gracePeriodDays: z.coerce
      .number()
      .int()
      .min(0)
      .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_GRACE_PERIOD_DAYS),
    autoRenewal: z.boolean(),
    renewalDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD date format')
      .optional(),
    discountPercent: z.coerce
      .number()
      .min(0)
      .max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_DISCOUNT_PERCENT)
      .optional(),
    reason: z.string().trim().max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_REASON_LENGTH).optional(),
    expectedRevision: z.coerce.number().int().min(0).optional(),
  })
  .strict();

export type SuperadminSubscriptionsOverviewActionRequestInput = z.infer<
  typeof SuperadminSubscriptionsOverviewActionRequestSchema
>;

export class SuperadminSubscriptionsOverviewSubscriptionActionRequestDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  declare subscriptionId: string;

  @ApiProperty({ maxLength: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PLAN_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PLAN_LENGTH)
  declare plan: string;

  @ApiProperty({ enum: ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'] })
  @IsIn(['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'])
  declare cycle: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Yearly';

  @ApiProperty({ minimum: 0 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  declare mrr: number;

  @ApiProperty({ enum: SUPERADMIN_SUBSCRIPTIONS_DISPLAY_STATUSES })
  @IsIn(SUPERADMIN_SUBSCRIPTIONS_DISPLAY_STATUSES)
  declare status: (typeof SUPERADMIN_SUBSCRIPTIONS_DISPLAY_STATUSES)[number];

  @ApiProperty({ minimum: 0, maximum: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_GRACE_PERIOD_DAYS })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_GRACE_PERIOD_DAYS)
  declare gracePeriodDays: number;

  @ApiProperty()
  @IsBoolean()
  declare autoRenewal: boolean;

  @ApiPropertyOptional({ example: '2027-01-31', description: 'Optional renewal date (YYYY-MM-DD).' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  renewalDate?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_DISCOUNT_PERCENT })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_DISCOUNT_PERCENT)
  discountPercent?: number;

  @ApiPropertyOptional({ maxLength: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_REASON_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_REASON_LENGTH)
  reason?: string;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  expectedRevision?: number;
}
