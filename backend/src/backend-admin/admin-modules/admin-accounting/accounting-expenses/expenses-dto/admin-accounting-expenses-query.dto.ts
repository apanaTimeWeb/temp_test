// RESPONSIBILITY: Validated query DTOs for expense list, categories, and detail endpoints (Rule 3, Rule 17, Rule 94, Rule 117).
// FLOW: AdminAccountingExpensesQueryController -> query DTO -> Service

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { ADMIN_ACCOUNTING_EXPENSE_STATUSES } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export class AdminAccountingExpensesListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_ACCOUNTING_EXPENSE_STATUSES })
  @IsOptional()
  @IsIn(ADMIN_ACCOUNTING_EXPENSE_STATUSES)
  declare status?: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare categoryId?: string;

  @ApiPropertyOptional({ example: 'Electricity', maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  declare categoryName?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare search?: string;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'startDate must be formatted as YYYY-MM-DD.' })
  declare startDate?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'endDate must be formatted as YYYY-MM-DD.' })
  declare endDate?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}

export class AdminAccountingExpensesKpisQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare categoryId?: string;

  @ApiPropertyOptional({ example: 'Electricity', maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  declare categoryName?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare search?: string;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'startDate must be formatted as YYYY-MM-DD.' })
  declare startDate?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'endDate must be formatted as YYYY-MM-DD.' })
  declare endDate?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}

export class AdminAccountingExpensesFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}
