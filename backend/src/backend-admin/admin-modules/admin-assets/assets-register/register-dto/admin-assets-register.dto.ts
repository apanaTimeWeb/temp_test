// RESPONSIBILITY: Validated DTO for creating a new branch asset (aligned to live DB column lengths).
// FLOW: AdminAssetsRegisterCommandController -> AdminAssetsRegisterCreateDto -> AdminAssetsRegisterService

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsISO4217CurrencyCode, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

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

export class AdminAssetsRegisterCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiProperty({ example: 'KB-AC-DAIKIN-01', maxLength: 40 })
  @IsString()
  @MaxLength(40)
  assetCode!: string;

  @ApiProperty({ example: 'Daikin 1.5T 5-Star Inverter Split AC', maxLength: 120 })
  @IsString()
  @MaxLength(120)
  name!: string;

  @ApiProperty({ enum: ADMIN_ASSET_CATEGORY_VALUES })
  @IsIn(ADMIN_ASSET_CATEGORY_VALUES)
  category!: AdminAssetCategory;

  @ApiPropertyOptional({ example: 'Floor 1 - Silent Study Hall A', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  locationWithinBranch?: string;

  @ApiPropertyOptional({ example: '2025-11-15', description: 'YYYY-MM-DD' })
  @IsOptional()
  @Matches(ADMIN_ASSETS_REGISTER_DATE_RE, { message: 'purchaseDate must be YYYY-MM-DD' })
  purchaseDate?: string;

  @ApiProperty({ example: '4800000', description: 'Minor units (paise) non-negative integer string' })
  @IsString()
  @Matches(/^\d{1,19}$/)
  purchaseCostMinor!: string;

  @ApiPropertyOptional({ example: '3840000', description: 'Minor units (paise) non-negative integer string' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,19}$/)
  currentBookValueMinor?: string;

  @ApiPropertyOptional({ example: 'INR' })
  @IsOptional()
  @IsString()
  @IsISO4217CurrencyCode()
  currency?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  vendorName?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  vendorContact?: string;

  @ApiPropertyOptional({ example: '2026-11-15', description: 'YYYY-MM-DD' })
  @IsOptional()
  @Matches(ADMIN_ASSETS_REGISTER_DATE_RE, { message: 'warrantyExpiryDate must be YYYY-MM-DD' })
  warrantyExpiryDate?: string;

  @ApiPropertyOptional({ enum: ADMIN_ASSET_AMC_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_ASSET_AMC_STATUS_VALUES)
  amcStatus?: AdminAssetAmcStatus;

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

  @ApiPropertyOptional({ example: '2026-11-15', description: 'YYYY-MM-DD' })
  @IsOptional()
  @Matches(ADMIN_ASSETS_REGISTER_DATE_RE, { message: 'amcExpiryDate must be YYYY-MM-DD' })
  amcExpiryDate?: string;

  @ApiPropertyOptional({ example: '2026-08-10', description: 'YYYY-MM-DD' })
  @IsOptional()
  @Matches(ADMIN_ASSETS_REGISTER_DATE_RE, { message: 'lastServiceDate must be YYYY-MM-DD' })
  lastServiceDate?: string;

  @ApiPropertyOptional({ example: '2026-11-10', description: 'YYYY-MM-DD' })
  @IsOptional()
  @Matches(ADMIN_ASSETS_REGISTER_DATE_RE, { message: 'nextScheduledServiceDate must be YYYY-MM-DD' })
  nextScheduledServiceDate?: string;

  @ApiPropertyOptional({ enum: ADMIN_ASSET_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_ASSET_STATUS_VALUES)
  status?: AdminAssetStatus;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  serialNumber?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
