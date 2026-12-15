// RESPONSIBILITY: Request DTOs for finance refunds (Rule 37, Rule 116).
// FLOW: AdminFinanceRefundsCommandController | AdminFinanceRefundsQueryController | AdminFinanceRefundsService -> AdminFinanceRefundCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminFinanceRefundCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare memberId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare paymentId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare securityDepositId?: string;

  @ApiPropertyOptional({ example: '2026-11-10' })
  @IsOptional()
  @IsDateString()
  declare exitDate?: string;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  declare depositHeldMinor?: number;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  declare deductionAmountMinor?: number;

  @ApiProperty({ example: 200000 })
  @IsInt()
  @Min(1)
  declare refundAmountMinor: number;

  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  declare currency?: string;

  @ApiProperty({ minLength: 3, maxLength: 255 })
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  declare reason: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  declare paymentMethod?: string;
}

export class AdminFinanceRefundStatusDto {
  @ApiProperty({ enum: ['PENDING', 'REQUESTED', 'APPROVED', 'PROCESSED', 'DISBURSED', 'REJECTED'] })
  @IsIn(['PENDING', 'REQUESTED', 'APPROVED', 'PROCESSED', 'DISBURSED', 'REJECTED'])
  declare status: 'PENDING' | 'REQUESTED' | 'APPROVED' | 'PROCESSED' | 'DISBURSED' | 'REJECTED';

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare processedBy?: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  declare rejectionReason?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  declare paymentMethod?: string;
}

export class AdminFinanceRefundsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['PENDING', 'REQUESTED', 'APPROVED', 'PROCESSED', 'DISBURSED', 'REJECTED'] })
  @IsOptional()
  @IsIn(['PENDING', 'REQUESTED', 'APPROVED', 'PROCESSED', 'DISBURSED', 'REJECTED'])
  declare status?: string;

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

  @ApiPropertyOptional({ example: '2026-04-01' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-04-30' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare dateTo?: string;
}
