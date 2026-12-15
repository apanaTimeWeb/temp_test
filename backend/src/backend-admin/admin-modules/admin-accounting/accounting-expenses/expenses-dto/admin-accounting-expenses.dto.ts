// RESPONSIBILITY: Request DTOs for accounting expenses (Rule 37, Rule 116).
// FLOW: AdminAccountingExpensesCommandController | AdminAccountingExpensesQueryController | AdminAccountingExpensesService -> AdminAccountingExpenseCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminAccountingExpenseCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ example: '2026-11-01' })
  @IsDateString()
  declare expenseDate: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare categoryId?: string;

  @ApiProperty({ example: 'Electricity', maxLength: 80 })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  declare categoryName: string;

  @ApiProperty({ example: 'Monthly electricity bill', maxLength: 255 })
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  declare description: string;

  @ApiProperty({ example: 520000 })
  @IsInt()
  @Min(1)
  declare amountMinor: number;

  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  declare currency?: string;

  @ApiPropertyOptional({ example: 'Satyam Gupta (Admin)', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare paidBy?: string;

  @ApiProperty({ enum: ['CASH', 'UPI', 'CARD', 'BANK', 'BANK_TRANSFER'] })
  @IsIn(['CASH', 'UPI', 'CARD', 'BANK', 'BANK_TRANSFER'])
  declare mode: 'CASH' | 'UPI' | 'CARD' | 'BANK' | 'BANK_TRANSFER';

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare vendorName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  declare receiptUrl?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  declare isPettyCashRequest?: boolean;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare requestedBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  declare notes?: string;
}

export class AdminAccountingExpenseApprovalDto {
  @ApiProperty({ enum: ['APPROVED', 'REJECTED'] })
  @IsIn(['APPROVED', 'REJECTED'])
  declare status: 'APPROVED' | 'REJECTED';

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare approvedBy?: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  declare rejectionReason?: string;
}

export class AdminAccountingExpensesListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['PENDING_APPROVAL', 'APPROVED', 'REJECTED'] })
  @IsOptional()
  @IsIn(['PENDING_APPROVAL', 'APPROVED', 'REJECTED'])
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
  @IsDateString()
  declare startDate?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsOptional()
  @IsDateString()
  declare endDate?: string;
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}
