// RESPONSIBILITY: Request DTOs for membership plans (Rule 37, Rule 116).
// FLOW: AdminMembersPlansCommandController | AdminMembersPlansQueryController | AdminMembersPlansService -> AdminMembersPlanCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsArray, IsIn, IsInt, IsObject, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';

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
