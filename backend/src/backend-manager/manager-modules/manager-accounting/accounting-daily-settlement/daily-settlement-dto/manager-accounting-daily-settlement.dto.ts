// RESPONSIBILITY: Validated and sanitized DTOs for manager daily cash settlements (Rules 3, 37, 46, 73, 94, 95, 109).
// FLOW: HTTP payload/query -> ManagerDailySettlementQueryDto | SettleManagerShiftDto -> Controller -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  MANAGER_DAILY_SETTLEMENT_MAX_BANK_REF_LENGTH,
  MANAGER_DAILY_SETTLEMENT_MAX_SAFE_MINOR,
  MANAGER_DAILY_SETTLEMENT_STATUS_FILTER_VALUES,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';

import type { ManagerDailySettlementStatusFilter } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';

function sanitizeOptionalText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const cleaned = value.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  return cleaned;
}

function normalizeOptionalStatus(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.trim().toUpperCase();
}

export class ManagerDailySettlementQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (ignored/forbidden if conflicting with JWT branch scope)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ description: 'Business date (YYYY-MM-DD or ISO-8601 date string)' })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiPropertyOptional({ description: 'When true and date is omitted, aggregates KPIs across all dates' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true' || value === '1')
  @IsBoolean()
  allDates?: boolean;

  @ApiPropertyOptional({ enum: MANAGER_DAILY_SETTLEMENT_STATUS_FILTER_VALUES })
  @IsOptional()
  @Transform(({ value }) => normalizeOptionalStatus(value))
  @IsString()
  @MaxLength(32)
  @IsIn(MANAGER_DAILY_SETTLEMENT_STATUS_FILTER_VALUES)
  status?: ManagerDailySettlementStatusFilter;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class SettleManagerShiftDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID for library-scoped admins; never overrides JWT branchId' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ description: 'Business settlement date (YYYY-MM-DD or ISO-8601)' })
  @IsOptional()
  @IsDateString()
  settlementDate?: string;

  @ApiPropertyOptional({ description: 'Accepted for payload compatibility only; verified JWT actorId is always used' })
  @IsOptional()
  @IsUUID()
  managerId?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @Transform(({ value }) => sanitizeOptionalText(value))
  @IsString()
  @MaxLength(120)
  managerName?: string;

  @ApiPropertyOptional({ minimum: 0, description: 'Opening drawer cash in integer minor units (paise)' })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MANAGER_DAILY_SETTLEMENT_MAX_SAFE_MINOR)
  openingCashMinor?: number;

  @ApiProperty({ minimum: 0, description: 'Actual counted handover cash in integer minor units (paise)' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MANAGER_DAILY_SETTLEMENT_MAX_SAFE_MINOR)
  actualHandoverCashMinor!: number;

  @ApiPropertyOptional({ minimum: 0, description: 'Retained drawer float kept for the next shift in integer minor units (paise)' })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MANAGER_DAILY_SETTLEMENT_MAX_SAFE_MINOR)
  retainedFloatMinor?: number;

  @ApiPropertyOptional({ maxLength: 500, description: 'HTTP(S) URL or relative upload path for bank deposit slip' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500)
  @Matches(/^(https?:\/\/[^\s"'<>]+|\/(?!\/)[^\s"'<>\\]*)$/i, {
    message: 'bankDepositSlipUrl must be an http(s) URL or safe relative path',
  })
  bankDepositSlipUrl?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_DAILY_SETTLEMENT_MAX_BANK_REF_LENGTH })
  @IsOptional()
  @Transform(({ value }) => sanitizeOptionalText(value))
  @IsString()
  @MaxLength(MANAGER_DAILY_SETTLEMENT_MAX_BANK_REF_LENGTH)
  bankReferenceNumber?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @Transform(({ value }) => sanitizeOptionalText(value))
  @IsString()
  @MaxLength(500)
  managerNotes?: string;
}
