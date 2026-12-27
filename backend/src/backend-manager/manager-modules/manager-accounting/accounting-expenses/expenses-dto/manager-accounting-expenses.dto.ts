// RESPONSIBILITY: Validated and sanitized DTOs aligned with live admin_expenses PG column widths and enums (Rules 3, 37, 46, 73, 95).
// FLOW: HTTP payload/query -> ManagerExpensesQueryDto | CreateManagerExpenseDto -> Controller -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsEnum, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  MANAGER_EXPENSES_CATEGORY_MAX_LEN,
  MANAGER_EXPENSES_DESCRIPTION_MAX_LEN,
  MANAGER_EXPENSES_MAX_AMOUNT_MINOR,
  MANAGER_EXPENSE_STATUS_FILTER_VALUES,
  ManagerExpensePaymentMode,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-constants/manager-accounting-expenses.constants.js';

import type { ManagerExpenseStatusFilter } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-constants/manager-accounting-expenses.constants.js';

function sanitizeText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

function normalizeUpper(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().toUpperCase() : value;
}

export class ManagerExpensesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (forbidden if conflicting with JWT branch scope)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: MANAGER_EXPENSE_STATUS_FILTER_VALUES })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsString()
  @MaxLength(32)
  @IsIn(MANAGER_EXPENSE_STATUS_FILTER_VALUES)
  status?: ManagerExpenseStatusFilter;

  @ApiPropertyOptional({ enum: ManagerExpensePaymentMode, description: 'Optional payment mode filter' })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsEnum(ManagerExpensePaymentMode)
  mode?: ManagerExpensePaymentMode;

  @ApiPropertyOptional({ maxLength: MANAGER_EXPENSES_CATEGORY_MAX_LEN })
  @IsOptional()
  @Transform(({ value }) => sanitizeText(value))
  @IsString()
  @MaxLength(MANAGER_EXPENSES_CATEGORY_MAX_LEN)
  category?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(({ value }) => sanitizeText(value))
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ description: 'Start expense date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'End expense date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateManagerExpenseDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID for library-scoped admins; never overrides JWT branchId' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ description: 'Business expense date (YYYY-MM-DD or ISO-8601)' })
  @IsOptional()
  @IsDateString()
  expenseDate?: string;

  @ApiPropertyOptional({ description: 'Optional expense category UUID (must belong to same library)' })
  @IsOptional() @IsUUID() categoryId?: string;
  @ApiProperty({ maxLength: MANAGER_EXPENSES_CATEGORY_MAX_LEN, description: 'Must match an active category name when categoryId is omitted' })
  @Transform(({ value }) => sanitizeText(value)) @IsString() @IsNotEmpty() @MaxLength(MANAGER_EXPENSES_CATEGORY_MAX_LEN) categoryName!: string;
  @ApiProperty({ maxLength: MANAGER_EXPENSES_DESCRIPTION_MAX_LEN })
  @Transform(({ value }) => sanitizeText(value)) @IsString() @IsNotEmpty() @MaxLength(MANAGER_EXPENSES_DESCRIPTION_MAX_LEN) description!: string;
  @ApiProperty({ minimum: 1, maximum: MANAGER_EXPENSES_MAX_AMOUNT_MINOR, description: 'Amount in integer minor units (paise)' })
  @Type(() => Number) @IsInt() @Min(1) @Max(MANAGER_EXPENSES_MAX_AMOUNT_MINOR) amountMinor!: number;
  @ApiProperty({ enum: ManagerExpensePaymentMode, description: 'Payment mode (case-insensitive input normalized to PG enum)' })
  @Transform(({ value }) => normalizeUpper(value)) @IsEnum(ManagerExpensePaymentMode) mode!: ManagerExpensePaymentMode;
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional() @Transform(({ value }) => sanitizeText(value)) @IsString() @MaxLength(120) paidBy?: string;
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional() @Transform(({ value }) => sanitizeText(value)) @IsString() @MaxLength(120) vendorName?: string;
  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional() @Transform(({ value }) => sanitizeText(value)) @IsString() @MaxLength(64) voucherNo?: string;

  @ApiPropertyOptional({ maxLength: 500, description: 'HTTP(S) URL or relative upload path' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500)
  @Matches(/^(https?:\/\/[^\s"'<>]+|\/(?!\/)[^\s"'<>\\]*)$/i, {
    message: 'receiptUrl must be an http(s) URL or safe relative path',
  })
  receiptUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPettyCashRequest?: boolean;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @Transform(({ value }) => sanitizeText(value))
  @IsString()
  @MaxLength(500)
  notes?: string;
}
