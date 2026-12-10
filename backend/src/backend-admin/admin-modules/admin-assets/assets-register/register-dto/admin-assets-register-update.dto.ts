// RESPONSIBILITY: Validated DTOs with Swagger metadata for assets register CRUD & AMC updates.
// FLOW: controllers/services -> AdminAssetsRegisterUpdateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_ASSET_AMC_STATUS_VALUES,
  ADMIN_ASSET_CATEGORY_VALUES,
  ADMIN_ASSET_STATUS_VALUES,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.js';

import type {
  AdminAssetAmcStatus,
  AdminAssetCategory,
  AdminAssetStatus,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';

export class AdminAssetsRegisterUpdateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  name?: string;

  @ApiPropertyOptional({ enum: ADMIN_ASSET_CATEGORY_VALUES })
  @IsOptional()
  @IsIn(ADMIN_ASSET_CATEGORY_VALUES)
  category?: AdminAssetCategory;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  locationWithinBranch?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,18}$/)
  currentBookValueMinor?: string;

  @ApiPropertyOptional({ enum: ADMIN_ASSET_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_ASSET_STATUS_VALUES)
  status?: AdminAssetStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  lastServiceDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  nextScheduledServiceDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  serialNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export { AdminAssetsRegisterUpdateAmcDto, AdminAssetsRegisterListQueryDto } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-dto/admin-assets-register-extra.dto.js';
