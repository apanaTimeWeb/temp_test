// RESPONSIBILITY: Validated DTOs for manager branch expenses.
// FLOW: ManagerAccountingExpensesCommandController | ManagerAccountingExpensesQueryController | ManagerAccountingExpensesRepository | ManagerAccountingExpensesService -> ManagerExpensesQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

const EXPENSE_STATUS_VALUES = ['PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'PAID', 'SETTLED'] as const;

export class ManagerExpensesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: EXPENSE_STATUS_VALUES })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  @IsIn(EXPENSE_STATUS_VALUES)
  status?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateManagerExpenseDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expenseDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  categoryId?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  categoryName!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  description!: string;

  @ApiProperty({ minimum: 1, maximum: 1000000000 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000000)
  amountMinor!: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  mode!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  paidBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  vendorName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  voucherNo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  receiptUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPettyCashRequest?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
