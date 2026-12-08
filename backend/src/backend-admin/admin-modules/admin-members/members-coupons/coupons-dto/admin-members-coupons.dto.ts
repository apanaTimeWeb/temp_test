// RESPONSIBILITY: DTOs for member discount coupons (Rule 37, Rule 116).
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import { IsDateString, IsIn, IsInt, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';

export class AdminMembersCouponCreateDto {
  @ApiProperty({ example: 'WELCOME10', minLength: 2, maxLength: 40 })
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  declare code: string;

  @ApiProperty({ enum: ['FLAT', 'PERCENT'] })
  @IsIn(['FLAT', 'PERCENT'])
  declare discountType: 'FLAT' | 'PERCENT';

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

  @ApiProperty({ example: '2027-12-31' })
  @IsDateString()
  declare validUntil: string;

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

export class AdminMembersCouponsListQueryDto extends PaginationQueryDto {}
