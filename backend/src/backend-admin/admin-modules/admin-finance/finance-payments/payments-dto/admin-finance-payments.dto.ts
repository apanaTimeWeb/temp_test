// RESPONSIBILITY: Request DTOs for finance payments (Rule 37, Rule 116).
// FLOW: AdminFinancePaymentsCommandController | AdminFinancePaymentsQueryController | AdminFinancePaymentsService -> AdminFinancePaymentCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminFinancePaymentCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare memberId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare couponId?: string;

  @ApiProperty({ example: '2026-11-01' })
  @IsDateString()
  declare paymentDate: string;

  @ApiProperty({ example: 150000, description: 'Amount in minor units (paise)' })
  @IsInt()
  @Min(1)
  declare amountMinor: number;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  declare lateFeeMinor?: number;

  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  declare currency?: string;

  @ApiProperty({ enum: ['CASH', 'UPI', 'CARD', 'BANK'] })
  @IsIn(['CASH', 'UPI', 'CARD', 'BANK'])
  declare mode: 'CASH' | 'UPI' | 'CARD' | 'BANK';

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare txnId?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare receivedBy?: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  declare remark?: string;
}

export class AdminFinancePaymentsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['PAID', 'COMPLETED', 'PENDING', 'REVERSED', 'REFUNDED', 'VOIDED'] })
  @IsOptional()
  @IsIn(['PAID', 'COMPLETED', 'PENDING', 'REVERSED', 'REFUNDED', 'VOIDED'])
  declare status?: string;

  @ApiPropertyOptional({ enum: ['CASH', 'UPI', 'CARD', 'BANK'] })
  @IsOptional()
  @IsIn(['CASH', 'UPI', 'CARD', 'BANK'])
  declare mode?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  declare format?: string;
  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}
