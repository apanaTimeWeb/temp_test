// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG security deposits & refunds schemas.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_DEPOSIT_MODE_ALIASES,
  MANAGER_DEPOSIT_REFUND_MODES,
  MANAGER_DEPOSIT_STATUSES,
  MANAGER_SECURITY_DEPOSITS_LIMITS,
  type ManagerDepositRefundMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-constants/manager-finance-security-deposits.constants.js';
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
  return MANAGER_DEPOSIT_MODE_ALIASES[key] ?? key;
}

export class ManagerSecurityDepositsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: [...MANAGER_DEPOSIT_STATUSES, 'ALL'] })
  @Transform(({ value }) => normalizeUpper(value))
  @IsOptional()
  @IsString()
  @IsIn([...MANAGER_DEPOSIT_STATUSES, 'ALL'])
  status?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_SECURITY_DEPOSITS_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_SECURITY_DEPOSITS_LIMITS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class RefundManagerSecurityDepositDto {
  @ApiPropertyOptional({ enum: [...MANAGER_DEPOSIT_REFUND_MODES, 'BANK_TRANSFER'] })
  @Transform(({ value }) => (value === undefined ? undefined : normalizeMode(value)))
  @IsOptional()
  @IsIn(MANAGER_DEPOSIT_REFUND_MODES)
  mode?: ManagerDepositRefundMode;

  @ApiPropertyOptional({ maxLength: MANAGER_SECURITY_DEPOSITS_LIMITS.REASON_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_SECURITY_DEPOSITS_LIMITS.REASON_MAX)
  reason?: string;

  @ApiPropertyOptional({ maxLength: 120, description: 'Dedicated UPI/bank transaction reference (stored in transaction_utr)' })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  referenceId?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: MANAGER_SECURITY_DEPOSITS_LIMITS.MAX_AMOUNT_MINOR })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MANAGER_SECURITY_DEPOSITS_LIMITS.MAX_AMOUNT_MINOR)
  deductionAmountMinor?: number;

  @ApiPropertyOptional({ maxLength: MANAGER_SECURITY_DEPOSITS_LIMITS.REASON_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_SECURITY_DEPOSITS_LIMITS.REASON_MAX)
  deductionReason?: string;
}

export class DeductManagerSecurityDepositDto {
  @ApiProperty({ minimum: 1, maximum: MANAGER_SECURITY_DEPOSITS_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MANAGER_SECURITY_DEPOSITS_LIMITS.MAX_AMOUNT_MINOR)
  deductionAmountMinor!: number;

  @ApiProperty({ maxLength: MANAGER_SECURITY_DEPOSITS_LIMITS.REASON_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '')
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_SECURITY_DEPOSITS_LIMITS.REASON_MAX)
  reason!: string;
}

export class CreateManagerSecurityDepositDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiProperty({ minimum: 1, maximum: MANAGER_SECURITY_DEPOSITS_LIMITS.MAX_AMOUNT_MINOR })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MANAGER_SECURITY_DEPOSITS_LIMITS.MAX_AMOUNT_MINOR)
  depositAmountMinor!: number;

  @ApiPropertyOptional({ enum: [...MANAGER_DEPOSIT_REFUND_MODES, 'BANK_TRANSFER'] })
  @Transform(({ value }) => (value === undefined ? undefined : normalizeMode(value)))
  @IsOptional()
  @IsIn(MANAGER_DEPOSIT_REFUND_MODES)
  mode?: ManagerDepositRefundMode;

  @ApiPropertyOptional({ maxLength: 32 })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(32)
  seatCode?: string;

  @ApiPropertyOptional({ example: '2026-12-27' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  collectedDate?: string;
}
