// RESPONSIBILITY: Request DTOs for membership plans (Rule 37, Rule 116).
// FLOW: AdminMembersPlansCommandController | AdminMembersPlansQueryController | AdminMembersPlansService -> AdminMembersPlanCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsArray, IsIn, IsInt, IsNumber, IsObject, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminMembersPlanCreateDto {
  @ApiProperty({ example: 'Premium Monthly', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare name: string;

  @ApiProperty({ example: 150000, description: 'Price in minor units (paise)' })
  @IsInt()
  @Min(0)
  declare priceMinor: number;

  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  declare currency?: string;

  @ApiProperty({ example: '1 Month', maxLength: 40 })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  declare durationLabel: string;

  @ApiProperty({ example: 30, minimum: 1 })
  @IsInt()
  @Min(1)
  declare durationDays: number;

  @ApiPropertyOptional({ type: [String], default: [] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  declare features?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  declare shiftRatesMinor?: Record<string, number>;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare multiShiftDiscount?: string;

  @ApiPropertyOptional({ default: 'ALL', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare branchApplicability?: string;
}

export class AdminMembersPlanUpdateDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  declare priceMinor?: number;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  declare durationLabel?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  declare durationDays?: number;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  declare features?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  declare shiftRatesMinor?: Record<string, number>;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare multiShiftDiscount?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare branchApplicability?: string;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'INACTIVE'] })
  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  declare status?: 'ACTIVE' | 'INACTIVE';
}

export class AdminMembersPlansListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ['ACTIVE', 'INACTIVE'] })
  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  declare status?: 'ACTIVE' | 'INACTIVE';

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

export class AdminMembersShiftPriceRuleDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  declare id: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  declare name: string;

  @IsString()
  @MaxLength(32)
  declare startTime: string;

  @IsString()
  @MaxLength(32)
  declare endTime: string;

  @IsNumber()
  @Min(0)
  declare monthlyPrice: number;

  @IsString()
  @MaxLength(60)
  declare hours: string;

  @IsString()
  @MaxLength(32)
  declare badge: string;
}

export class AdminMembersDurationTierRuleDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  declare id: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  declare name: string;

  @IsInt()
  @Min(1)
  @Max(60)
  declare months: number;

  @IsNumber()
  @Min(0)
  @Max(90)
  declare discountPercent: number;
}

export class AdminMembersPricingRulesUpsertDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminMembersShiftPriceRuleDto)
  declare shifts: AdminMembersShiftPriceRuleDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminMembersDurationTierRuleDto)
  declare durationTiers: AdminMembersDurationTierRuleDto[];

  @IsNumber()
  @Min(0)
  declare lockerMonthlyFee: number;

  @IsNumber()
  @Min(0)
  declare reservedSeatMonthlyFee: number;

  @IsNumber()
  @Min(0)
  @Max(50)
  declare multiShiftDiscountPercent: number;

  @IsNumber()
  @Min(0)
  declare defaultRegistrationFee: number;

  @IsNumber()
  @Min(0)
  declare defaultSecurityDeposit: number;
}
