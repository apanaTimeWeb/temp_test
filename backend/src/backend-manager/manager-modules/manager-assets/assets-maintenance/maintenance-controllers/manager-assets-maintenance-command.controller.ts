// RESPONSIBILITY: Query & Command controllers for manager asset maintenance logs (Rule 48).
// FLOW: HTTP request -> ManagerAssetsMaintenanceCommandController -> ManagerAssetsMaintenanceService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_ASSETS_MAINTENANCE_RATE_TIERS } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';
import {
  CreateManagerAssetMaintenanceDto,
  UpdateManagerAssetMaintenanceStatusDto,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-dto/manager-assets-maintenance.dto.js';
import { ManagerAssetsMaintenanceService } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-services/manager-assets-maintenance.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAssetMaintenanceDomain } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-domain/manager-assets-maintenance.domain.js';

@ApiTags('Manager Assets - Maintenance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/assets/maintenance')
export class ManagerAssetsMaintenanceCommandController {
  constructor(private readonly service: ManagerAssetsMaintenanceService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Report an asset issue and mark asset under maintenance' })
  createLog(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerAssetMaintenanceDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceDomain>> {
    return this.service.createLog(libraryId, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update maintenance log status, link expense, and restore asset to WORKING when completed' })
  updateStatus(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateManagerAssetMaintenanceStatusDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceDomain>> {
    return this.service.updateStatus(libraryId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Soft delete a maintenance ticket log' })
  deleteLog(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    return this.service.deleteLog(libraryId, id);
  }
}
