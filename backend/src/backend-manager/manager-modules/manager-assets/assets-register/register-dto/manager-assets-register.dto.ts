// RESPONSIBILITY: Validated and sanitized DTOs aligned with live admin_assets PG column widths and enums (Rules 3, 37, 46, 95).
// FLOW: HTTP payload/query -> DTOs -> Controller -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  MANAGER_ASSETS_REGISTER_LIMITS,
  MANAGER_ASSETS_REGISTER_MAX_COST_MINOR,
  MANAGER_ASSET_REGISTER_STATUS_INPUTS,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';

import type { ManagerAssetRegisterStatusInput } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';

function sanitizeText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

function normalizeUpper(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().toUpperCase().replace(/-/g, '_') : value;
}

export class ManagerAssetsRegisterQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (403 if outside JWT branch scope)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: MANAGER_ASSET_REGISTER_STATUS_INPUTS })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(MANAGER_ASSET_REGISTER_STATUS_INPUTS)
  status?: ManagerAssetRegisterStatusInput;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateManagerAssetDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID for library-scoped admin (JWT branch takes precedence)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiProperty({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.NAME_MAX })
  @Transform(({ value }) => sanitizeText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.NAME_MAX)
  name!: string;

  @ApiProperty({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.CATEGORY_MAX })
  @Transform(({ value }) => sanitizeText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.CATEGORY_MAX)
  category!: string;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.LOCATION_MAX })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.LOCATION_MAX)
  locationWithinBranch?: string;

  @ApiPropertyOptional({ description: 'Purchase date (YYYY-MM-DD or ISO-8601)' })
  @IsOptional()
  @IsDateString()
  purchaseDate?: string;

  @ApiProperty({ minimum: 0, maximum: MANAGER_ASSETS_REGISTER_MAX_COST_MINOR })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MANAGER_ASSETS_REGISTER_MAX_COST_MINOR)
  purchaseCostMinor!: number;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.VENDOR_NAME_MAX })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.VENDOR_NAME_MAX)
  vendorName?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.SERIAL_NUMBER_MAX })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.SERIAL_NUMBER_MAX)
  serialNumber?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.NOTES_MAX })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.NOTES_MAX)
  notes?: string;
}

export class UpdateManagerAssetDto {
  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.NAME_MAX })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.NAME_MAX)
  name?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.LOCATION_MAX })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.LOCATION_MAX)
  locationWithinBranch?: string;

  @ApiPropertyOptional({ enum: MANAGER_ASSET_REGISTER_STATUS_INPUTS })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(MANAGER_ASSET_REGISTER_STATUS_INPUTS)
  status?: ManagerAssetRegisterStatusInput;

  @ApiPropertyOptional({ maxLength: MANAGER_ASSETS_REGISTER_LIMITS.NOTES_MAX })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_ASSETS_REGISTER_LIMITS.NOTES_MAX)
  notes?: string;
}
