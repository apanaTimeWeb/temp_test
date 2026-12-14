// RESPONSIBILITY: Validated DTOs for manager asset maintenance logs.
// FLOW: ManagerAssetsMaintenanceCommandController | ManagerAssetsMaintenanceQueryController | ManagerAssetsMaintenanceRepository | ManagerAssetsMaintenanceService -> ManagerAssetsMaintenanceQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { MANAGER_ASSET_MAINTENANCE_STATUSES } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';

export class ManagerAssetsMaintenanceQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: MANAGER_ASSET_MAINTENANCE_STATUSES })
  @IsOptional()
  @IsIn(MANAGER_ASSET_MAINTENANCE_STATUSES)
  status?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateManagerAssetMaintenanceDto {
  @ApiProperty()
  @IsUUID('4')
  assetId!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  issue!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  scheduledDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  vendorName?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 1000000000 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000000)
  costMinor?: number;
}

export class UpdateManagerAssetMaintenanceStatusDto {
  @ApiProperty({ enum: MANAGER_ASSET_MAINTENANCE_STATUSES })
  @IsIn(MANAGER_ASSET_MAINTENANCE_STATUSES)
  status!: (typeof MANAGER_ASSET_MAINTENANCE_STATUSES)[number];

  @ApiPropertyOptional({ minimum: 0, maximum: 1000000000 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000000)
  costMinor?: number;
}
