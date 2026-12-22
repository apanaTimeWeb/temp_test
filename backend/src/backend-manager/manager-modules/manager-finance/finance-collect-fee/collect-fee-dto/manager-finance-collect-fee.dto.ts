// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG column widths and mode enum.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

import {
  MANAGER_COLLECT_FEE_LIMITS,
  MANAGER_COLLECT_FEE_MODE_ALIASES,
  MANAGER_COLLECT_FEE_PAYMENT_MODES,
  type ManagerCollectFeePaymentMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim();
  return clean.length > 0 ? clean : undefined;
}

function normalizePaymentMode(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const key = value.trim().toUpperCase();
  return MANAGER_COLLECT_FEE_MODE_ALIASES[key] ?? key;
}

export class ManagerCollectFeeLookupQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ maxLength: MANAGER_COLLECT_FEE_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_COLLECT_FEE_LIMITS.SEARCH_MAX)
  q?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class ManagerCollectFeeValidateCouponQueryDto {
  @ApiProperty({ example: 'DIS-100', minLength: 1, maxLength: MANAGER_COLLECT_FEE_LIMITS.COUPON_CODE_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsString()
  @MinLength(1)
  @MaxLength(MANAGER_COLLECT_FEE_LIMITS.COUPON_CODE_MAX)
  code!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR)
  amountMinor?: number;
}

export class CreateManagerCollectFeeDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiProperty({ minimum: 1, maximum: MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR)
  amountMinor!: number;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MANAGER_COLLECT_FEE_LIMITS.MAX_AMOUNT_MINOR)
  lateFeeMinor?: number;

  @ApiProperty({ enum: [...MANAGER_COLLECT_FEE_PAYMENT_MODES, 'BANK_TRANSFER'] })
  @Transform(({ value }) => normalizePaymentMode(value))
  @IsIn(MANAGER_COLLECT_FEE_PAYMENT_MODES)
  mode!: ManagerCollectFeePaymentMode;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  couponId?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Optional payment promise UUID fulfilled by this collection' })
  @IsOptional()
  @IsUUID()
  promiseId?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_COLLECT_FEE_LIMITS.COUPON_CODE_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_COLLECT_FEE_LIMITS.COUPON_CODE_MAX)
  couponCode?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_COLLECT_FEE_LIMITS.TXN_ID_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_COLLECT_FEE_LIMITS.TXN_ID_MAX)
  txnId?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_COLLECT_FEE_LIMITS.RECEIVED_BY_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_COLLECT_FEE_LIMITS.RECEIVED_BY_MAX)
  receivedBy?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_COLLECT_FEE_LIMITS.REMARK_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_COLLECT_FEE_LIMITS.REMARK_MAX)
  remark?: string;
}
