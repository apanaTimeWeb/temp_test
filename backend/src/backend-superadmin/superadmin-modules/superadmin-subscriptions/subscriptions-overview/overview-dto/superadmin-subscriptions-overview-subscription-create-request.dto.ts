// RESPONSIBILITY: Request/response contract for subscriptions-overview (subscription create request); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: CommandController -> CreateService -> SuperadminSubscriptionsOverviewCreateRequestSchema / DTO

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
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
    plan: z.string().trim().min(1).max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_PLAN_LENGTH),
    cycle: z.enum(['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly']),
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
  @ApiProperty({ minLength: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MIN_TENANT_LENGTH, maxLength: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_TENANT_LENGTH })
  @IsString()
  @MinLength(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MIN_TENANT_LENGTH)
  @MaxLength(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_TENANT_LENGTH)
  declare tenant: string;

  @ApiProperty()
  @IsEmail()
  declare email: string;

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
  declare customPrice: number;

  @ApiProperty({ minimum: 1, maximum: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_BRANCHES_COUNT })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_BRANCHES_COUNT)
  declare branchesCount: number;

  @ApiProperty({ default: false })
  @IsBoolean()
  declare isTrial: boolean;

  @ApiPropertyOptional({ maxLength: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_COUPON_CODE_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_COUPON_CODE_LENGTH)
  couponCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  libraryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  planId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsISO8601()
  startsAt?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsISO8601()
  expiresAt?: string | null;
}
