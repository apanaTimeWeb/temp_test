// RESPONSIBILITY: Validated and sanitized DTOs aligned with live admin_assets PG column widths and enums (Rules 3, 37, 46, 95).
// FLOW: HTTP payload/query -> DTOs -> Controller -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsISO4217CurrencyCode, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  MANAGER_ASSETS_REGISTER_LIMITS,
  MANAGER_ASSETS_REGISTER_MAX_COST_MINOR,
  MANAGER_ASSET_CATEGORY_VALUES,
  MANAGER_ASSET_REGISTER_STATUS_INPUTS,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';

import type { ManagerAssetRegisterStatusInput } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';

const sanitizeText = (v: unknown): unknown => (typeof v === 'string' ? v.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim() : v);
const normalizeUpper = (v: unknown): unknown => (typeof v === 'string' ? v.trim().toUpperCase().replace(/-/g, '_') : v);

export class ManagerAssetsRegisterQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() branchId?: string;

  @ApiPropertyOptional({ enum: MANAGER_ASSET_REGISTER_STATUS_INPUTS })
  @IsOptional() @Transform(({ value }) => normalizeUpper(value)) @IsIn(MANAGER_ASSET_REGISTER_STATUS_INPUTS)
  status?: ManagerAssetRegisterStatusInput;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.CATEGORY_MAX })
  @IsOptional() @Transform(({ value }) => sanitizeText(value)) @IsString() @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.CATEGORY_MAX)
  category?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional() @Transform(({ value }) => sanitizeText(value)) @IsString() @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsString() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateManagerAssetDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() branchId?: string;

  @ApiProperty({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.NAME_MAX })
  @Transform(({ value }) => sanitizeText(value)) @IsString() @IsNotEmpty() @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.NAME_MAX)
  name!: string;

  @ApiProperty({ enum: MANAGER_ASSET_CATEGORY_VALUES, maxLength: MANAGER_ASSETS_REGISTER_LIMITS.CATEGORY_MAX })
  @Transform(({ value }) => normalizeUpper(value)) @IsString() @IsNotEmpty() @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.CATEGORY_MAX) @IsIn(MANAGER_ASSET_CATEGORY_VALUES)
  category!: string;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.LOCATION_MAX })
  @Transform(({ value }) => sanitizeText(value)) @IsOptional() @IsString() @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.LOCATION_MAX)
  locationWithinBranch?: string;

  @ApiPropertyOptional({ description: 'Purchase date (YYYY-MM-DD or ISO-8601)' })
  @IsOptional() @IsDateString() purchaseDate?: string;

  @ApiPropertyOptional({ description: 'Warranty expiry date (YYYY-MM-DD or ISO-8601)' })
  @IsOptional() @IsDateString() warrantyExpiryDate?: string;

  @ApiProperty({ minimum: 0, maximum: MANAGER_ASSETS_REGISTER_MAX_COST_MINOR })
  @Type(() => Number) @IsInt() @Min(0) @Max(MANAGER_ASSETS_REGISTER_MAX_COST_MINOR)
  purchaseCostMinor!: number;

  @ApiPropertyOptional({ description: 'ISO-4217 currency code' })
  @IsOptional() @Transform(({ value }) => normalizeUpper(value)) @IsString() @IsISO4217CurrencyCode()
  currency?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.VENDOR_NAME_MAX })
  @Transform(({ value }) => sanitizeText(value)) @IsOptional() @IsString() @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.VENDOR_NAME_MAX)
  vendorName?: string;

  @ApiPropertyOptional({ enum: MANAGER_ASSET_REGISTER_STATUS_INPUTS })
  @IsOptional() @Transform(({ value }) => normalizeUpper(value)) @IsIn(MANAGER_ASSET_REGISTER_STATUS_INPUTS)
  status?: ManagerAssetRegisterStatusInput;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.SERIAL_NUMBER_MAX })
  @Transform(({ value }) => sanitizeText(value)) @IsOptional() @IsString() @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.SERIAL_NUMBER_MAX)
  serialNumber?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.NOTES_MAX })
  @Transform(({ value }) => sanitizeText(value)) @IsOptional() @IsString() @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.NOTES_MAX)
  notes?: string;
}

export class UpdateManagerAssetDto {
  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.NAME_MAX })
  @Transform(({ value }) => sanitizeText(value)) @IsOptional() @IsString() @IsNotEmpty() @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.NAME_MAX)
  name?: string;

  @ApiPropertyOptional({ enum: MANAGER_ASSET_CATEGORY_VALUES, maxLength: MANAGER_ASSETS_REGISTER_LIMITS.CATEGORY_MAX })
  @Transform(({ value }) => normalizeUpper(value)) @IsOptional() @IsString() @IsNotEmpty() @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.CATEGORY_MAX) @IsIn(MANAGER_ASSET_CATEGORY_VALUES)
  category?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.LOCATION_MAX })
  @Transform(({ value }) => sanitizeText(value)) @IsOptional() @IsString() @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.LOCATION_MAX)
  locationWithinBranch?: string;

  @ApiPropertyOptional() @IsOptional() @IsDateString() purchaseDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() warrantyExpiryDate?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_ASSETS_REGISTER_MAX_COST_MINOR })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(MANAGER_ASSETS_REGISTER_MAX_COST_MINOR)
  purchaseCostMinor?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_ASSETS_REGISTER_MAX_COST_MINOR })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(MANAGER_ASSETS_REGISTER_MAX_COST_MINOR)
  currentBookValueMinor?: number;

  @ApiPropertyOptional({ description: 'ISO-4217 currency code' })
  @IsOptional() @Transform(({ value }) => normalizeUpper(value)) @IsString() @IsISO4217CurrencyCode()
  currency?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.VENDOR_NAME_MAX })
  @Transform(({ value }) => sanitizeText(value)) @IsOptional() @IsString() @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.VENDOR_NAME_MAX)
  vendorName?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.SERIAL_NUMBER_MAX })
  @Transform(({ value }) => sanitizeText(value)) @IsOptional() @IsString() @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.SERIAL_NUMBER_MAX)
  serialNumber?: string;

  @ApiPropertyOptional({ enum: MANAGER_ASSET_REGISTER_STATUS_INPUTS })
  @IsOptional() @Transform(({ value }) => normalizeUpper(value)) @IsIn(MANAGER_ASSET_REGISTER_STATUS_INPUTS)
  status?: ManagerAssetRegisterStatusInput;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.NOTES_MAX })
  @Transform(({ value }) => sanitizeText(value)) @IsOptional() @IsString() @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.NOTES_MAX)
  notes?: string;
}
