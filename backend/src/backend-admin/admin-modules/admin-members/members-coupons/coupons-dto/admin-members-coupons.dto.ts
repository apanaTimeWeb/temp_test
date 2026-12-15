// RESPONSIBILITY: DTOs for member discount coupons (Rule 37, Rule 116).
// FLOW: AdminMembersCouponsCommandController | AdminMembersCouponsQueryController | AdminMembersCouponsService -> AdminMembersCouponCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsIn, IsInt, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminMembersCouponCreateDto {
  @ApiProperty({ example: 'WELCOME10', minLength: 2, maxLength: 40 })
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  declare code: string;

  @ApiProperty({ enum: ['FLAT', 'PERCENT', 'PERCENTAGE'] })
  @IsIn(['FLAT', 'PERCENT', 'PERCENTAGE'])
  declare discountType: 'FLAT' | 'PERCENT' | 'PERCENTAGE';

  @ApiProperty({ example: 10, minimum: 1 })
  @IsInt()
  @Min(1)
  declare discountValue: number;

  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  declare currency?: string;

  @ApiPropertyOptional({ default: 100, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  declare maxUses?: number;

  @ApiPropertyOptional({ example: '2027-12-31' })
  @IsOptional()
  @IsDateString()
  declare validUntil?: string;

  @ApiPropertyOptional({ example: '2027-12-31' })
  @IsOptional()
  @IsDateString()
  declare expiryDate?: string;

  @ApiPropertyOptional({ default: 'All Branches', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare branchApplicability?: string;
}

export class AdminMembersCouponUpdateDto {
  @ApiPropertyOptional({ enum: ['ACTIVE', 'EXPIRED', 'DISABLED'] })
  @IsOptional()
  @IsIn(['ACTIVE', 'EXPIRED', 'DISABLED'])
  declare status?: 'ACTIVE' | 'EXPIRED' | 'DISABLED';

  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  declare maxUses?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  declare validUntil?: string;
}

export class AdminMembersCouponsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ['ACTIVE', 'EXPIRED', 'DISABLED'] })
  @IsOptional()
  @IsIn(['ACTIVE', 'EXPIRED', 'DISABLED'])
  declare status?: 'ACTIVE' | 'EXPIRED' | 'DISABLED';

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

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare branchApplicability?: string;
}
