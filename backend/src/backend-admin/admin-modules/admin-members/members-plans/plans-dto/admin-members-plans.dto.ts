// RESPONSIBILITY: Request DTOs for membership plan CRUD and listing (Rule 37, Rule 116).
// FLOW: controllers | services -> admin-members-plans.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ArrayMaxSize, IsArray, IsIn, IsInt, IsISO4217CurrencyCode, IsObject, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_MEMBERS_PLANS_DEFAULT_CURRENCY,
  PLAN_CURRENCY_RE,
  PLAN_FORMATS,
  PLAN_INT4_MAX,
  PLAN_SHIFT_SELECTION_MODES,
  PLAN_STATUSES,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-constants/admin-members-plans.constants.js';

export class AdminMembersPlanCreateDto {
  @ApiProperty({ example: 'Premium Monthly', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare name: string;

  @ApiProperty({ example: 150000, description: 'Price in minor units (paise)' })
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare priceMinor: number;

  @ApiPropertyOptional({ default: ADMIN_MEMBERS_PLANS_DEFAULT_CURRENCY })
  @IsOptional()
  @IsString()
  @Matches(PLAN_CURRENCY_RE)
  @IsISO4217CurrencyCode({ message: 'currency must be a valid ISO-4217 currency code' })
  declare currency?: string;

  @ApiProperty({ example: '1 Month', maxLength: 40 })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  declare durationLabel: string;

  @ApiProperty({ example: 30, minimum: 1 })
  @IsInt()
  @Min(1)
  @Max(PLAN_INT4_MAX)
  declare durationDays: number;

  @ApiPropertyOptional({ type: [String], default: [] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  declare features?: string[];

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsObject()
  declare shiftRatesMinor?: Record<string, number> | null;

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

  @ApiPropertyOptional({ type: [String], default: [], description: 'Bound admin_shifts UUIDs; empty means all shifts.' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsUUID(undefined, { each: true })
  declare applicableShiftIds?: string[];

  @ApiPropertyOptional({ enum: PLAN_SHIFT_SELECTION_MODES, default: 'ALL_SHIFTS' })
  @IsOptional()
  @IsIn(PLAN_SHIFT_SELECTION_MODES)
  declare shiftSelectionMode?: (typeof PLAN_SHIFT_SELECTION_MODES)[number];

  @ApiPropertyOptional({ nullable: true, description: 'Optional regular price in minor units for savings display.' })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare comparePriceMinor?: number | null;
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
  @Max(Number.MAX_SAFE_INTEGER)
  declare priceMinor?: number;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  declare durationLabel?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(PLAN_INT4_MAX)
  declare durationDays?: number;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  declare features?: string[];

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsObject()
  declare shiftRatesMinor?: Record<string, number> | null;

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

  @ApiPropertyOptional({ type: [String], description: 'Bound admin_shifts UUIDs; empty means all shifts.' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsUUID(undefined, { each: true })
  declare applicableShiftIds?: string[];

  @ApiPropertyOptional({ enum: PLAN_SHIFT_SELECTION_MODES })
  @IsOptional()
  @IsIn(PLAN_SHIFT_SELECTION_MODES)
  declare shiftSelectionMode?: (typeof PLAN_SHIFT_SELECTION_MODES)[number];

  @ApiPropertyOptional({ nullable: true, description: 'Optional regular price in minor units for savings display.' })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare comparePriceMinor?: number | null;

  @ApiPropertyOptional({ enum: PLAN_STATUSES })
  @IsOptional()
  @IsIn(PLAN_STATUSES)
  declare status?: (typeof PLAN_STATUSES)[number];
}

export class AdminMembersPlansListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: PLAN_STATUSES })
  @IsOptional()
  @IsIn(PLAN_STATUSES)
  declare status?: (typeof PLAN_STATUSES)[number];

  @ApiPropertyOptional({ enum: PLAN_FORMATS })
  @IsOptional()
  @IsIn(PLAN_FORMATS)
  declare format?: (typeof PLAN_FORMATS)[number];

  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare search?: string;
}
