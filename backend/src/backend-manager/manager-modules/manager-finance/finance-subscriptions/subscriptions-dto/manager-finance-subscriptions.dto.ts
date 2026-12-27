// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG subscriptions, shifts, and payments schemas.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_SUBSCRIPTION_MODE_ALIASES, MANAGER_SUBSCRIPTION_PAYMENT_MODES, MANAGER_SUBSCRIPTION_STATUSES,
  MANAGER_SUBSCRIPTIONS_LIMITS, type ManagerSubscriptionPaymentMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
  return clean.length > 0 ? clean : undefined;
}
function normalizeUpper(value: unknown): unknown {
  const clean = sanitizeOptional(value);
  return typeof clean === 'string' ? clean.toUpperCase() : clean;
}
function normalizeMode(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const key = value.trim().toUpperCase();
  return MANAGER_SUBSCRIPTION_MODE_ALIASES[key] ?? key;
}

export class ManagerFinanceSubscriptionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() branchId?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() memberId?: string;
  @ApiPropertyOptional({ enum: [...MANAGER_SUBSCRIPTION_STATUSES, 'ALL'] })
  @Transform(({ value }) => normalizeUpper(value)) @IsOptional() @IsString() @IsIn([...MANAGER_SUBSCRIPTION_STATUSES, 'ALL']) status?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_SUBSCRIPTIONS_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_SUBSCRIPTIONS_LIMITS.SEARCH_MAX) search?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_SUBSCRIPTIONS_LIMITS.PLAN_NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_SUBSCRIPTIONS_LIMITS.PLAN_NAME_MAX) plan?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_SUBSCRIPTIONS_LIMITS.SHIFT_NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_SUBSCRIPTIONS_LIMITS.SHIFT_NAME_MAX) shift?: string;
  @ApiPropertyOptional({ enum: ['json', 'rag'] }) @IsOptional() @IsIn(['json', 'rag']) format?: 'json' | 'rag';
}

export class CancelManagerSubscriptionDto {
  @ApiPropertyOptional({ maxLength: MANAGER_SUBSCRIPTIONS_LIMITS.REASON_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_SUBSCRIPTIONS_LIMITS.REASON_MAX) reason?: string;
}

export class RenewManagerSubscriptionDto {
  @ApiProperty({ minimum: 1, maximum: MANAGER_SUBSCRIPTIONS_LIMITS.MAX_MONTHS })
  @Type(() => Number) @IsInt() @Min(1) @Max(MANAGER_SUBSCRIPTIONS_LIMITS.MAX_MONTHS) months!: number;
  @ApiProperty({ minimum: 1, maximum: MANAGER_SUBSCRIPTIONS_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number) @IsInt() @Min(1) @Max(MANAGER_SUBSCRIPTIONS_LIMITS.MAX_AMOUNT_MINOR) amountPaidMinor!: number;
  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_SUBSCRIPTIONS_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(MANAGER_SUBSCRIPTIONS_LIMITS.MAX_AMOUNT_MINOR) discountMinor?: number;
  @ApiProperty({ enum: [...MANAGER_SUBSCRIPTION_PAYMENT_MODES, 'BANK_TRANSFER'] })
  @Transform(({ value }) => normalizeMode(value)) @IsString() @IsIn(MANAGER_SUBSCRIPTION_PAYMENT_MODES) paymentMode!: ManagerSubscriptionPaymentMode;
  @ApiPropertyOptional({ maxLength: MANAGER_SUBSCRIPTIONS_LIMITS.TXN_REF_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_SUBSCRIPTIONS_LIMITS.TXN_REF_MAX) referenceNo?: string;
  @ApiPropertyOptional({ maxLength: 40 })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(40) couponCode?: string;
}

export class UpgradeManagerSubscriptionDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() targetPlanId?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() targetShiftId?: string;
  @ApiProperty({ maxLength: MANAGER_SUBSCRIPTIONS_LIMITS.PLAN_NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '') @IsString() @IsNotEmpty() @MaxLength(MANAGER_SUBSCRIPTIONS_LIMITS.PLAN_NAME_MAX) newPlanName!: string;
  @ApiProperty({ maxLength: MANAGER_SUBSCRIPTIONS_LIMITS.SHIFT_NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '') @IsString() @IsNotEmpty() @MaxLength(MANAGER_SUBSCRIPTIONS_LIMITS.SHIFT_NAME_MAX) newShiftName!: string;
  @ApiProperty({ minimum: 0, maximum: MANAGER_SUBSCRIPTIONS_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number) @IsInt() @Min(0) @Max(MANAGER_SUBSCRIPTIONS_LIMITS.MAX_AMOUNT_MINOR) netPayableMinor!: number;
  @ApiPropertyOptional({ enum: [...MANAGER_SUBSCRIPTION_PAYMENT_MODES, 'BANK_TRANSFER'] })
  @Transform(({ value }) => (value === undefined ? undefined : normalizeMode(value))) @IsOptional() @IsIn(MANAGER_SUBSCRIPTION_PAYMENT_MODES) paymentMode?: ManagerSubscriptionPaymentMode;
}

export class BulkNotifyManagerSubscriptionsDto {
  @ApiProperty({ enum: ['SMS', 'EMAIL'] })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value)) @IsIn(['SMS', 'EMAIL']) channel!: 'SMS' | 'EMAIL';
  @ApiProperty({ type: [String] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(MANAGER_SUBSCRIPTIONS_LIMITS.BULK_NOTIFY_MAX_RECIPIENTS) @IsUUID(undefined, { each: true }) subscriptionIds!: string[];
  @ApiPropertyOptional({ maxLength: MANAGER_SUBSCRIPTIONS_LIMITS.NOTIF_TITLE_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_SUBSCRIPTIONS_LIMITS.NOTIF_TITLE_MAX) subject?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_SUBSCRIPTIONS_LIMITS.NOTIF_BODY_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_SUBSCRIPTIONS_LIMITS.NOTIF_BODY_MAX) message?: string;
}
