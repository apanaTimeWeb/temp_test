// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG column widths and mode enum.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

import {
  MANAGER_COLLECT_FEE_LIMITS,
  MANAGER_COLLECT_FEE_MODE_ALIASES,
  MANAGER_COLLECT_FEE_PAYMENT_MODES,
  type ManagerCollectFeePaymentMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
  return clean.length > 0 ? clean : undefined;
}

function normalizePaymentMode(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const key = value.trim().toUpperCase();
  return MANAGER_COLLECT_FEE_MODE_ALIASES[key] ?? key;
}

export class ManagerCollectFeeLookupQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ maxLength: MANAGER_COLLECT_FEE_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_COLLECT_FEE_LIMITS.SEARCH_MAX)
  q?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsString() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class ManagerCollectFeeValidateCouponQueryDto {
  @ApiProperty({ example: 'DIS-100', minLength: 1, maxLength: MANAGER_COLLECT_FEE_LIMITS.COUPON_CODE_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsString() @MinLength(1) @MaxLength(MANAGER_COLLECT_FEE_LIMITS.COUPON_CODE_MAX)
  code!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR)
  amountMinor?: number;
}

export class CollectFeeCompositeItemDto {
  @ApiProperty({ maxLength: 64 })
  @Transform(({ value }) => sanitizeOptional(value) ?? '') @IsString() @MinLength(1) @MaxLength(64)
  id!: string;

  @ApiProperty({ maxLength: 120 })
  @Transform(({ value }) => sanitizeOptional(value) ?? '') @IsString() @MinLength(1) @MaxLength(120)
  label!: string;

  @ApiProperty({ minimum: 0, maximum: MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number) @IsInt() @Min(0) @Max(MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR)
  amountMinor!: number;

  @ApiPropertyOptional({ maxLength: 40 })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(40)
  type?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(40)
  category?: string;
}

export class CreateManagerCollectFeeDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID()
  memberId!: string;

  @ApiProperty({ minimum: 0, maximum: MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number) @IsInt() @Min(0) @Max(MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR)
  amountMinor!: number;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR)
  lateFeeMinor?: number;

  @ApiPropertyOptional({ example: '2026-12-26' })
  @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/)
  paymentDate?: string;

  @ApiPropertyOptional({ example: '2026-12' })
  @IsOptional() @IsString() @Matches(/^\d{4}-(0[1-9]|1[0-2])$/)
  billingMonth?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 36 })
  @Type(() => Number) @IsOptional() @IsInt() @Min(1) @Max(36)
  monthsToRenew?: number;

  @ApiProperty({ enum: [...MANAGER_COLLECT_FEE_PAYMENT_MODES, 'BANK_TRANSFER'] })
  @Transform(({ value }) => normalizePaymentMode(value)) @IsIn(MANAGER_COLLECT_FEE_PAYMENT_MODES)
  mode!: ManagerCollectFeePaymentMode;

  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID()
  couponId?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Optional payment promise UUID fulfilled by this collection' })
  @IsOptional() @IsUUID()
  promiseId?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_COLLECT_FEE_LIMITS.COUPON_CODE_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_COLLECT_FEE_LIMITS.COUPON_CODE_MAX)
  couponCode?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_COLLECT_FEE_LIMITS.TXN_ID_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_COLLECT_FEE_LIMITS.TXN_ID_MAX)
  txnId?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_COLLECT_FEE_LIMITS.RECEIVED_BY_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_COLLECT_FEE_LIMITS.RECEIVED_BY_MAX)
  receivedBy?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_COLLECT_FEE_LIMITS.REMARK_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_COLLECT_FEE_LIMITS.REMARK_MAX)
  remark?: string;

  @ApiPropertyOptional({ type: [CollectFeeCompositeItemDto], description: 'Optional multi-item receipt breakdown' })
  @IsOptional() @IsArray() @ArrayMaxSize(10) @ValidateNested({ each: true }) @Type(() => CollectFeeCompositeItemDto)
  compositeItems?: CollectFeeCompositeItemDto[];

  @ApiPropertyOptional({ enum: ['monthly', 'dues', 'fine', 'partial', 'locker'] })
  @IsOptional() @IsString() @IsIn(['monthly', 'dues', 'fine', 'partial', 'locker'])
  collectionType?: 'monthly' | 'dues' | 'fine' | 'partial' | 'locker';

  @ApiPropertyOptional({ example: '2026-12-26' })
  @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/)
  periodStart?: string;

  @ApiPropertyOptional({ example: '2027-01-26' })
  @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/)
  periodEnd?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR)
  targetAmountMinor?: number;

  @ApiPropertyOptional({ example: '2027-01-05', description: 'Optional promised payment date for remaining due on partial payment' })
  @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/)
  promisedDate?: string;
}
