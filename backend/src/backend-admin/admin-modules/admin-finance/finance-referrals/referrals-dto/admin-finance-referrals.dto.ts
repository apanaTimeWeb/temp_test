// RESPONSIBILITY: Request DTOs for referrals and payout vouchers (Rule 37, Rule 116).
// FLOW: AdminFinanceReferralsCommandController | AdminFinanceReferralsQueryController | AdminFinanceReferralsService -> AdminFinanceReferralCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsArray, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminFinanceReferralCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare referrerMemberId: string;

  @ApiPropertyOptional({ type: [String], default: [] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  declare referredMemberNames?: string[];

  @ApiProperty({ example: 10000 })
  @IsInt()
  @Min(0)
  declare bonusEarnedMinor: number;

  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  declare currency?: string;
}

export class AdminFinanceReferralVoucherCreateDto {
  @ApiProperty({ example: 10000 })
  @IsInt()
  @Min(1)
  declare amountMinor: number;

  @ApiPropertyOptional({ enum: ['FEE_ADJUSTMENT', 'CASH_UPI'], default: 'FEE_ADJUSTMENT' })
  @IsOptional()
  @IsIn(['FEE_ADJUSTMENT', 'CASH_UPI'])
  declare mode?: 'FEE_ADJUSTMENT' | 'CASH_UPI';

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare utrReference?: string;

  @ApiPropertyOptional({ example: 'Admin', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare authorizedBy?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  declare notes?: string;
}

export class AdminFinanceReferralsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  declare format?: string;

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare search?: string;
}
