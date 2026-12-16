// RESPONSIBILITY: Request DTOs for security deposits (Rule 37, Rule 116).
// FLOW: AdminFinanceSecurityDepositsCommandController | AdminFinanceSecurityDepositsQueryController | AdminFinanceSecurityDepositsService -> AdminFinanceSecurityDepositCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminFinanceSecurityDepositCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare memberId: string;

  @ApiProperty({ example: 150000 })
  @IsInt()
  @Min(1)
  declare depositAmountMinor: number;

  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  declare currency?: string;

  @ApiProperty({ example: 'Branch Manager', maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare collectedBy: string;

  @ApiProperty({ example: '2026-11-01' })
  @IsDateString()
  declare collectedDate: string;

  @ApiPropertyOptional({ example: 'A-12', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare seatCode?: string;
}

export class AdminFinanceSecurityDepositSettleDto {
  @ApiPropertyOptional({ enum: ['HELD', 'REFUNDED', 'FORFEITED'] })
  @IsOptional()
  @IsIn(['HELD', 'REFUNDED', 'FORFEITED'])
  declare status?: 'HELD' | 'REFUNDED' | 'FORFEITED';

  @ApiPropertyOptional({ enum: ['HELD', 'REFUNDED', 'FORFEITED'] })
  @IsOptional()
  @IsIn(['HELD', 'REFUNDED', 'FORFEITED'])
  declare action?: 'HELD' | 'REFUNDED' | 'FORFEITED';

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  declare deductionAmountMinor?: number;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  declare deductedAmountMinor?: number;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  declare deductionReason?: string;

  @ApiPropertyOptional({ example: '2026-11-15' })
  @IsOptional()
  @IsDateString()
  declare refundedDate?: string;
}

export class AdminFinanceSecurityDepositsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['HELD', 'REFUNDED', 'FORFEITED'] })
  @IsOptional()
  @IsIn(['HELD', 'REFUNDED', 'FORFEITED'])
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
  @IsDateString()
  declare dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-04-30' })
  @IsOptional()
  @IsDateString()
  declare dateTo?: string;
}
