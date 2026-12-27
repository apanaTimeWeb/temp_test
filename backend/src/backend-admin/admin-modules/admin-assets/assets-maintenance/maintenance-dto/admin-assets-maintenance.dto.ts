// RESPONSIBILITY: Validated query DTOs for admin assets maintenance list and KPI endpoints.
// FLOW: controller -> ListQueryDto | KpiQueryDto -> service

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_MAINTENANCE_PRIORITY_VALUES,
  ADMIN_MAINTENANCE_STATUS_VALUES,
  ADMIN_MAINTENANCE_TYPE_VALUES,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-constants/admin-assets-maintenance.constants.js';

import type {
  AdminMaintenancePriority,
  AdminMaintenanceStatus,
  AdminMaintenanceType,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-domain/admin-assets-maintenance.domain.js';

export class AdminAssetsMaintenanceListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_MAINTENANCE_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_MAINTENANCE_STATUS_VALUES)
  status?: AdminMaintenanceStatus;

  @ApiPropertyOptional({ enum: ADMIN_MAINTENANCE_PRIORITY_VALUES })
  @IsOptional()
  @IsIn(ADMIN_MAINTENANCE_PRIORITY_VALUES)
  priority?: AdminMaintenancePriority;

  @ApiPropertyOptional({ enum: ADMIN_MAINTENANCE_TYPE_VALUES })
  @IsOptional()
  @IsIn(ADMIN_MAINTENANCE_TYPE_VALUES)
  maintenanceType?: AdminMaintenanceType;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class AdminAssetsMaintenanceKpiQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;
}
