// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG manager_payment_promises schema.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_PAYMENT_PROMISE_MODE_ALIASES,
  MANAGER_PAYMENT_PROMISE_MODES,
  MANAGER_PAYMENT_PROMISE_STATUSES,
  MANAGER_PAYMENT_PROMISES_LIMITS,
  type ManagerPaymentPromiseMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-constants/manager-finance-payment-promises.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim();
  return clean.length > 0 ? clean : undefined;
}

function sanitizeNullable(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim();
}

function normalizeMode(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const key = value.trim().toUpperCase();
  return MANAGER_PAYMENT_PROMISE_MODE_ALIASES[key] ?? key;
}

function normalizeUpper(value: unknown): unknown {
  const clean = sanitizeOptional(value);
  return typeof clean === 'string' ? clean.toUpperCase() : clean;
}

export class ManagerPaymentPromisesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: [...MANAGER_PAYMENT_PROMISE_STATUSES, 'ALL'] })
  @Transform(({ value }) => normalizeUpper(value))
  @IsOptional()
  @IsString()
  @IsIn([...MANAGER_PAYMENT_PROMISE_STATUSES, 'ALL'])
  status?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_PAYMENT_PROMISES_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_PAYMENT_PROMISES_LIMITS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateManagerPaymentPromiseDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiProperty({ minimum: 1, maximum: MANAGER_PAYMENT_PROMISES_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MANAGER_PAYMENT_PROMISES_LIMITS.MAX_AMOUNT_MINOR)
  promisedAmountMinor!: number;

  @ApiProperty({ example: '2026-12-30' })
  @IsDateString()
  expectedDate!: string;

  @ApiPropertyOptional({ maxLength: MANAGER_PAYMENT_PROMISES_LIMITS.NOTES_MAX })
  @Transform(({ value }) => sanitizeNullable(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_PAYMENT_PROMISES_LIMITS.NOTES_MAX)
  notes?: string;
}

export class UpdateManagerPaymentPromiseDto {
  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  expectedDate?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: MANAGER_PAYMENT_PROMISES_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MANAGER_PAYMENT_PROMISES_LIMITS.MAX_AMOUNT_MINOR)
  promisedAmountMinor?: number;

  @ApiPropertyOptional({ maxLength: MANAGER_PAYMENT_PROMISES_LIMITS.NOTES_MAX })
  @Transform(({ value }) => sanitizeNullable(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_PAYMENT_PROMISES_LIMITS.NOTES_MAX)
  notes?: string;
}

export class MarkPaymentPromisePaidDto {
  @ApiPropertyOptional({ enum: [...MANAGER_PAYMENT_PROMISE_MODES, 'BANK_TRANSFER'], default: 'CASH' })
  @Transform(({ value }) => normalizeMode(value))
  @IsOptional()
  @IsIn(MANAGER_PAYMENT_PROMISE_MODES)
  mode?: ManagerPaymentPromiseMode;

  @ApiPropertyOptional({ maxLength: MANAGER_PAYMENT_PROMISES_LIMITS.TXN_ID_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_PAYMENT_PROMISES_LIMITS.TXN_ID_MAX)
  txnId?: string;

  @ApiPropertyOptional({ example: '2026-12-26', description: 'Optional settlement date (YYYY-MM-DD); defaults to tenant business date' })
  @IsOptional()
  @IsDateString()
  paymentDate?: string;
}
