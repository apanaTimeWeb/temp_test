// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG payment modes and widths.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_RENEWALS_FILTERS,
  MANAGER_RENEWALS_LIMITS,
  MANAGER_RENEWALS_MODE_ALIASES,
  MANAGER_RENEWALS_PAYMENT_MODES,
  type ManagerRenewalsPaymentMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim();
  return clean.length > 0 ? clean : undefined;
}

function normalizeMode(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const key = value.trim().toUpperCase();
  return MANAGER_RENEWALS_MODE_ALIASES[key] ?? key;
}

export class ManagerFinanceRenewalsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ default: 30, minimum: 1, maximum: MANAGER_RENEWALS_LIMITS.DAYS_AHEAD_MAX })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MANAGER_RENEWALS_LIMITS.DAYS_AHEAD_MAX)
  daysAhead?: number;

  @ApiPropertyOptional({ enum: MANAGER_RENEWALS_FILTERS })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsOptional()
  @IsString()
  @IsIn(MANAGER_RENEWALS_FILTERS)
  filter?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_RENEWALS_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_RENEWALS_LIMITS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  plan?: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(255)
  shift?: string;

  @ApiPropertyOptional({ enum: ['all', 'due_only'] })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsOptional()
  @IsIn(['all', 'due_only'])
  due?: 'all' | 'due_only';

  @ApiPropertyOptional({ example: '2026-01-01' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  dateTo?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class RenewManagerMemberDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  planId?: string;

  @ApiPropertyOptional({ description: 'When true, renew without a membership plan using member shift rate pro-rated by durationDays.' })
  @IsOptional()
  @IsBoolean()
  manualMode?: boolean;

  @ApiPropertyOptional({ minimum: 1, maximum: 3650, default: 30, description: 'Custom renewal duration in days for manual/no-plan renewals.' })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3650)
  durationDays?: number;

  @ApiProperty({ minimum: 1, maximum: MANAGER_RENEWALS_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MANAGER_RENEWALS_LIMITS.MAX_AMOUNT_MINOR)
  amountPaidMinor!: number;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_RENEWALS_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MANAGER_RENEWALS_LIMITS.MAX_AMOUNT_MINOR)
  discountMinor?: number;

  @ApiProperty({ enum: [...MANAGER_RENEWALS_PAYMENT_MODES, 'BANK_TRANSFER'] })
  @Transform(({ value }) => normalizeMode(value))
  @IsIn(MANAGER_RENEWALS_PAYMENT_MODES)
  paymentMode!: ManagerRenewalsPaymentMode;

  @ApiPropertyOptional({ maxLength: 40, description: 'Optional active promo coupon code validated atomically against admin_coupons.' })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(40)
  couponCode?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_RENEWALS_LIMITS.REMARK_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_RENEWALS_LIMITS.REMARK_MAX)
  remark?: string;

  @ApiPropertyOptional({ type: [String], description: 'Optional open manager_fines UUIDs settled alongside this renewal' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsUUID(undefined, { each: true })
  fineIds?: string[];
}

export class BulkNotifyManagerRenewalsDto {
  @ApiProperty({ enum: ['SMS', 'EMAIL'] })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsIn(['SMS', 'EMAIL'])
  channel!: 'SMS' | 'EMAIL';

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MANAGER_RENEWALS_LIMITS.BULK_NOTIFY_MAX_RECIPIENTS)
  @IsUUID(undefined, { each: true })
  memberIds!: string[];

  @ApiPropertyOptional({ maxLength: MANAGER_RENEWALS_LIMITS.NOTIF_TITLE_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_RENEWALS_LIMITS.NOTIF_TITLE_MAX)
  subject?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_RENEWALS_LIMITS.NOTIF_BODY_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_RENEWALS_LIMITS.NOTIF_BODY_MAX)
  message?: string;
}
