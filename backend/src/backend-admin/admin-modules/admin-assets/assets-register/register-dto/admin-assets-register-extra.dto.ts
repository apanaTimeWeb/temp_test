// RESPONSIBILITY: Validated DTOs for AMC updates, asset list filters, and KPI queries.
// FLOW: controllers -> AdminAssetsRegisterUpdateAmcDto | ListQueryDto | KpiQueryDto -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_ASSET_AMC_STATUS_VALUES,
  ADMIN_ASSET_CATEGORY_VALUES,
  ADMIN_ASSET_STATUS_VALUES,
  ADMIN_ASSETS_REGISTER_DATE_RE,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.js';

import type {
  AdminAssetAmcStatus,
  AdminAssetCategory,
  AdminAssetStatus,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';

export class AdminAssetsRegisterUpdateAmcDto {
  @ApiProperty({ enum: ADMIN_ASSET_AMC_STATUS_VALUES })
  @IsIn(ADMIN_ASSET_AMC_STATUS_VALUES)
  amcStatus!: AdminAssetAmcStatus;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  amcVendorName?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  amcVendorContact?: string;

  @ApiPropertyOptional({ example: '2027-06-10', description: 'YYYY-MM-DD' })
  @IsOptional()
  @Matches(ADMIN_ASSETS_REGISTER_DATE_RE, { message: 'amcExpiryDate must be YYYY-MM-DD' })
  amcExpiryDate?: string;

  @ApiPropertyOptional({ example: '2026-09-15', description: 'YYYY-MM-DD' })
  @IsOptional()
  @Matches(ADMIN_ASSETS_REGISTER_DATE_RE, { message: 'lastServiceDate must be YYYY-MM-DD' })
  lastServiceDate?: string;

  @ApiPropertyOptional({ example: '2026-12-15', description: 'YYYY-MM-DD' })
  @IsOptional()
  @Matches(ADMIN_ASSETS_REGISTER_DATE_RE, { message: 'nextScheduledServiceDate must be YYYY-MM-DD' })
  nextScheduledServiceDate?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class AdminAssetsRegisterListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_ASSET_CATEGORY_VALUES })
  @IsOptional()
  @IsIn(ADMIN_ASSET_CATEGORY_VALUES)
  category?: AdminAssetCategory;

  @ApiPropertyOptional({ enum: ADMIN_ASSET_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_ASSET_STATUS_VALUES)
  status?: AdminAssetStatus;

  @ApiPropertyOptional({ enum: ADMIN_ASSET_AMC_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_ASSET_AMC_STATUS_VALUES)
  amcStatus?: AdminAssetAmcStatus;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class AdminAssetsRegisterKpiQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
