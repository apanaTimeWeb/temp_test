// RESPONSIBILITY: Validated DTOs with Swagger metadata for assets register CRUD & AMC updates.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';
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

export class AdminAssetsRegisterCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiProperty({ example: 'KB-AC-DAIKIN-01' })
  @IsString()
  @MaxLength(64)
  assetCode!: string;

  @ApiProperty({ example: 'Daikin 1.5T 5-Star Inverter Split AC' })
  @IsString()
  @MaxLength(160)
  name!: string;

  @ApiProperty({ enum: ADMIN_ASSET_CATEGORY_VALUES })
  @IsIn(ADMIN_ASSET_CATEGORY_VALUES)
  category!: AdminAssetCategory;

  @ApiPropertyOptional({ example: 'Floor 1 - Silent Study Hall A' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  locationWithinBranch?: string;

  @ApiPropertyOptional({ example: '2025-11-15' })
  @IsOptional()
  @IsDateString()
  purchaseDate?: string;

  @ApiProperty({ example: '4800000', description: 'Minor units (paise) integer string' })
  @IsString()
  @Matches(/^\d{1,18}$/)
  purchaseCostMinor!: string;

  @ApiPropertyOptional({ example: '3840000', description: 'Minor units (paise) integer string' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,18}$/)
  currentBookValueMinor?: string;

  @ApiPropertyOptional({ example: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  vendorName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  vendorContact?: string;

  @ApiPropertyOptional({ example: '2026-11-15' })
  @IsOptional()
  @IsDateString()
  warrantyExpiryDate?: string;

  @ApiPropertyOptional({ enum: ADMIN_ASSET_AMC_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_ASSET_AMC_STATUS_VALUES)
  amcStatus?: AdminAssetAmcStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  amcVendorName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  amcVendorContact?: string;

  @ApiPropertyOptional({ example: '2026-11-15' })
  @IsOptional()
  @IsDateString()
  amcExpiryDate?: string;

  @ApiPropertyOptional({ example: '2026-08-10' })
  @IsOptional()
  @IsDateString()
  lastServiceDate?: string;

  @ApiPropertyOptional({ example: '2026-11-10' })
  @IsOptional()
  @IsDateString()
  nextScheduledServiceDate?: string;

  @ApiPropertyOptional({ enum: ADMIN_ASSET_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_ASSET_STATUS_VALUES)
  status?: AdminAssetStatus;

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

export class AdminAssetsRegisterUpdateAmcDto {
  @ApiProperty({ enum: ADMIN_ASSET_AMC_STATUS_VALUES })
  @IsIn(ADMIN_ASSET_AMC_STATUS_VALUES)
  amcStatus!: AdminAssetAmcStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  amcVendorName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  amcVendorContact?: string;

  @ApiPropertyOptional({ example: '2027-06-10' })
  @IsOptional()
  @IsDateString()
  amcExpiryDate?: string;

  @ApiPropertyOptional({ example: '2026-09-15' })
  @IsOptional()
  @IsDateString()
  lastServiceDate?: string;

  @ApiPropertyOptional({ example: '2026-12-15' })
  @IsOptional()
  @IsDateString()
  nextScheduledServiceDate?: string;
}
