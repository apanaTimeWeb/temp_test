// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG manager_fines & admin_payments widths and enums.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_FINES_MODE_ALIASES,
  MANAGER_FINES_PAYMENT_MODES,
  MANAGER_FINES_PAYMENTS_LIMITS,
  MANAGER_FINES_STATUSES,
  MANAGER_FINES_TYPES,
  type ManagerFinePaymentMode,
  type ManagerFineType,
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

  @ApiPropertyOptional({ enum: [...MANAGER_FINES_TYPES, 'ALL'] })
  @Transform(({ value }) => normalizeUpper(value))
  @IsOptional()
  @IsString()
  @IsIn([...MANAGER_FINES_TYPES, 'ALL'])
  fineType?: string;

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

  @ApiPropertyOptional({ enum: ['all', 'today', 'this_week', 'this_month', 'custom'], default: 'all' })
  @IsOptional()
  @IsString()
  @IsIn(['all', 'today', 'this_week', 'this_month', 'custom'])
  timeHorizon?: 'all' | 'today' | 'this_week' | 'this_month' | 'custom';

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'fromDate must be YYYY-MM-DD' })
  fromDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'toDate must be YYYY-MM-DD' })
  toDate?: string;
}

export class CreateManagerFineDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiProperty({ enum: MANAGER_FINES_TYPES })
  @Transform(({ value }) => normalizeUpper(value))
  @IsString()
  @IsIn(MANAGER_FINES_TYPES)
  fineType!: ManagerFineType;

  @ApiProperty({ minimum: 1, maximum: MANAGER_FINES_PAYMENTS_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MANAGER_FINES_PAYMENTS_LIMITS.MAX_AMOUNT_MINOR)
  amountMinor!: number;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'Optional due date YYYY-MM-DD (defaults to tenant business date)' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'dueDate must be YYYY-MM-DD' })
  dueDate?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 3650 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3650)
  daysOverdue?: number;

  @ApiPropertyOptional({ maxLength: MANAGER_FINES_PAYMENTS_LIMITS.WAIVE_REASON_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_FINES_PAYMENTS_LIMITS.WAIVE_REASON_MAX)
  reason?: string;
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

export class SetManagerFineRenewalFlagDto {
  @ApiProperty({ description: 'Persist whether this open fine is flagged for inclusion on next renewal' })
  @IsBoolean()
  addToRenewal!: boolean;
}
