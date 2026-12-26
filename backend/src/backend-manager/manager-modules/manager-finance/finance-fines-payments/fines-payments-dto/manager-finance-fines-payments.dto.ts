// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG manager_fines & admin_payments widths and enums.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_FINES_MODE_ALIASES,
  MANAGER_FINES_PAYMENT_MODES,
  MANAGER_FINES_PAYMENTS_LIMITS,
  MANAGER_FINES_STATUSES,
  type ManagerFinePaymentMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-constants/manager-finance-fines-payments.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim();
  return clean.length > 0 ? clean : undefined;
}

function normalizeUpper(value: unknown): unknown {
  const clean = sanitizeOptional(value);
  return typeof clean === 'string' ? clean.toUpperCase() : clean;
}

function normalizeMode(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const key = value.trim().toUpperCase();
  return MANAGER_FINES_MODE_ALIASES[key] ?? key;
}

export class ManagerFinesPaymentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: [...MANAGER_FINES_STATUSES, 'ALL'] })
  @Transform(({ value }) => normalizeUpper(value))
  @IsOptional()
  @IsString()
  @IsIn([...MANAGER_FINES_STATUSES, 'ALL'])
  status?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_FINES_PAYMENTS_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_FINES_PAYMENTS_LIMITS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';

  @ApiPropertyOptional({ enum: ['fines', 'payments'], default: 'fines' })
  @IsOptional()
  @IsString()
  @IsIn(['fines', 'payments'])
  kind?: 'fines' | 'payments';
}

export class WaiveManagerFineDto {
  @ApiPropertyOptional({ minimum: 1, maximum: MANAGER_FINES_PAYMENTS_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MANAGER_FINES_PAYMENTS_LIMITS.MAX_AMOUNT_MINOR)
  waiveAmountMinor?: number;

  @ApiProperty({ maxLength: MANAGER_FINES_PAYMENTS_LIMITS.WAIVE_REASON_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '')
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_FINES_PAYMENTS_LIMITS.WAIVE_REASON_MAX)
  reason!: string;
}

export class CollectManagerFineDto {
  @ApiProperty({ enum: [...MANAGER_FINES_PAYMENT_MODES, 'BANK_TRANSFER'] })
  @Transform(({ value }) => normalizeMode(value))
  @IsIn(MANAGER_FINES_PAYMENT_MODES)
  mode!: ManagerFinePaymentMode;

  @ApiPropertyOptional({ minimum: 1, maximum: MANAGER_FINES_PAYMENTS_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MANAGER_FINES_PAYMENTS_LIMITS.MAX_AMOUNT_MINOR)
  amountPaidMinor?: number;

  @ApiPropertyOptional({ maxLength: MANAGER_FINES_PAYMENTS_LIMITS.TXN_ID_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_FINES_PAYMENTS_LIMITS.TXN_ID_MAX)
  txnId?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_FINES_PAYMENTS_LIMITS.RECEIVED_BY_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_FINES_PAYMENTS_LIMITS.RECEIVED_BY_MAX)
  receivedBy?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_FINES_PAYMENTS_LIMITS.REMARK_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_FINES_PAYMENTS_LIMITS.REMARK_MAX)
  remark?: string;
}
