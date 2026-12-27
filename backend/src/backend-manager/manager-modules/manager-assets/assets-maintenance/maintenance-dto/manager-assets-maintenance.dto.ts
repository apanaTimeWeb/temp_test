// RESPONSIBILITY: Validated and sanitized DTOs aligned with live manager_asset_maintenance_logs PG widths and enums (Rules 3, 37, 46, 95).
// FLOW: HTTP payload/query -> DTOs -> Controller -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  MANAGER_ASSETS_MAINTENANCE_ISSUE_MAX_LEN,
  MANAGER_ASSETS_MAINTENANCE_MAX_COST_MINOR,
  MANAGER_ASSET_MAINTENANCE_EXPENSE_MODES,
  MANAGER_ASSET_MAINTENANCE_STATUSES,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';

import type {
  ManagerAssetMaintenanceExpenseModeInput,
  ManagerAssetMaintenanceStatusInput,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';

function sanitizeText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

function normalizeUpper(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().toUpperCase().replace(/-/g, '_') : value;
}

export class ManagerAssetsMaintenanceQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (forbidden if conflicting with JWT branch scope)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: MANAGER_ASSET_MAINTENANCE_STATUSES })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(MANAGER_ASSET_MAINTENANCE_STATUSES)
  status?: ManagerAssetMaintenanceStatusInput;

  @ApiPropertyOptional({ enum: ['ROUTINE', 'URGENT', 'EMERGENCY'] })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(['ROUTINE', 'URGENT', 'EMERGENCY'])
  priority?: 'ROUTINE' | 'URGENT' | 'EMERGENCY';

  @ApiPropertyOptional({ enum: ['PREVENTIVE', 'BREAKDOWN', 'INSPECTION'] })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(['PREVENTIVE', 'BREAKDOWN', 'INSPECTION'])
  maintenanceType?: 'PREVENTIVE' | 'BREAKDOWN' | 'INSPECTION';

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(({ value }) => sanitizeText(value))
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateManagerAssetMaintenanceDto {
  @ApiProperty({ description: 'Target asset UUID inside authenticated library/branch' })
  @IsUUID()
  assetId!: string;

  @ApiProperty({ maxLength: MANAGER_ASSETS_MAINTENANCE_ISSUE_MAX_LEN })
  @Transform(({ value }) => sanitizeText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_ASSETS_MAINTENANCE_ISSUE_MAX_LEN)
  issue!: string;

  @ApiPropertyOptional({ description: 'Optional scheduled visit date (YYYY-MM-DD or ISO-8601)' })
  @IsOptional()
  @IsDateString()
  scheduledDate?: string;

  @ApiPropertyOptional({ maxLength: 160 })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(160)
  vendorName?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_ASSETS_MAINTENANCE_MAX_COST_MINOR })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MANAGER_ASSETS_MAINTENANCE_MAX_COST_MINOR)
  costMinor?: number;

  @ApiPropertyOptional({ enum: ['ROUTINE', 'URGENT', 'EMERGENCY'], default: 'ROUTINE' })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(['ROUTINE', 'URGENT', 'EMERGENCY'])
  priority?: 'ROUTINE' | 'URGENT' | 'EMERGENCY';

  @ApiPropertyOptional({ enum: ['PREVENTIVE', 'BREAKDOWN', 'INSPECTION'], default: 'PREVENTIVE' })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(['PREVENTIVE', 'BREAKDOWN', 'INSPECTION'])
  maintenanceType?: 'PREVENTIVE' | 'BREAKDOWN' | 'INSPECTION';

  @ApiPropertyOptional({ description: 'Persist whether completing this paid ticket should auto-create an expense voucher' })
  @IsOptional()
  @IsBoolean()
  autoPostToExpenses?: boolean;

  @ApiPropertyOptional({ enum: ['PETTY_CASH', 'BANK_DIRECT'], description: 'Preferred fund source persisted on the open ticket' })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(['PETTY_CASH', 'BANK_DIRECT'])
  expensePaymentSource?: 'PETTY_CASH' | 'BANK_DIRECT';
}

export class UpdateManagerAssetMaintenanceStatusDto {
  @ApiProperty({ enum: MANAGER_ASSET_MAINTENANCE_STATUSES })
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(MANAGER_ASSET_MAINTENANCE_STATUSES)
  status!: ManagerAssetMaintenanceStatusInput;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_ASSETS_MAINTENANCE_MAX_COST_MINOR })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MANAGER_ASSETS_MAINTENANCE_MAX_COST_MINOR)
  costMinor?: number;

  @ApiPropertyOptional({ enum: MANAGER_ASSET_MAINTENANCE_EXPENSE_MODES, description: 'Required payment mode for auto-generated maintenance expense when completing a paid ticket' })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(MANAGER_ASSET_MAINTENANCE_EXPENSE_MODES)
  mode?: ManagerAssetMaintenanceExpenseModeInput;

  @ApiPropertyOptional({ description: 'When false, completing a paid ticket skips auto-creating an admin_expenses row (default true)' })
  @IsOptional()
  @IsBoolean()
  autoPostToExpenses?: boolean;

  @ApiPropertyOptional({ description: 'When true, flags the auto-created admin_expenses row as a petty cash request' })
  @IsOptional()
  @IsBoolean()
  isPettyCashRequest?: boolean;
}
