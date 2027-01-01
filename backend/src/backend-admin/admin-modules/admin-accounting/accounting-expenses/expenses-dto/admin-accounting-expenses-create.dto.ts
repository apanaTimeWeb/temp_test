// RESPONSIBILITY: Validated create payload DTO for operating expenses (Rule 3, Rule 37, Rule 116).
// FLOW: AdminAccountingExpensesCommandController -> AdminAccountingExpenseCreateDto -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsISO4217CurrencyCode, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

import { ADMIN_ACCOUNTING_EXPENSE_MODES } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const trimStr = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class AdminAccountingExpenseCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ example: '2026-11-01', description: 'Expense business date (YYYY-MM-DD, Rule 71).' })
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'expenseDate must be formatted as YYYY-MM-DD.' })
  declare expenseDate: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare categoryId?: string;

  @ApiProperty({ example: 'Electricity', maxLength: 80 })
  @Transform(trimStr)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  declare categoryName: string;

  @ApiProperty({ example: 'Monthly electricity bill', maxLength: 255 })
  @Transform(trimStr)
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  declare description: string;

  @ApiProperty({ example: 520000, minimum: 1, maximum: Number.MAX_SAFE_INTEGER })
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  declare amountMinor: number;

  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @IsString()
  @IsISO4217CurrencyCode()
  declare currency?: string;

  @ApiPropertyOptional({ example: 'Satyam Gupta (Admin)', maxLength: 120 })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare paidBy?: string;

  @ApiProperty({ enum: ADMIN_ACCOUNTING_EXPENSE_MODES })
  @IsIn(ADMIN_ACCOUNTING_EXPENSE_MODES)
  declare mode: 'CASH' | 'UPI' | 'CARD' | 'BANK' | 'BANK_TRANSFER';

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(120)
  declare vendorName?: string;

  @ApiPropertyOptional({ maxLength: 1000, description: 'Safe http/https bill or receipt URL or single-slash relative upload path.' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @Matches(/^(https?:\/\/[^\s"'<>]+|\/(?!\/)[^\s"'<>\\]*)$/i, { message: 'receiptUrl must be an http(s) URL or safe relative path.' })
  @MaxLength(1000)
  declare receiptUrl?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  declare isPettyCashRequest?: boolean;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(120)
  declare requestedBy?: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(2000)
  declare notes?: string;
}
