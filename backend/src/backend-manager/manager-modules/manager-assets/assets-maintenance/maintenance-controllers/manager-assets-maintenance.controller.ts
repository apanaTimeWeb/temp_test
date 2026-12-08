// RESPONSIBILITY: Query & Command controllers for manager asset maintenance logs (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapManagerAssetsMaintenanceListToRag } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-mappers/manager-assets-maintenance-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_ASSETS_MAINTENANCE_RATE_TIERS } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';
import type { ManagerAssetMaintenanceDomain } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-domain/manager-assets-maintenance.domain.js';
import {
  CreateManagerAssetMaintenanceDto,
  ManagerAssetsMaintenanceQueryDto,
  UpdateManagerAssetMaintenanceStatusDto,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-dto/manager-assets-maintenance.dto.js';
import { ManagerAssetsMaintenanceService } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-services/manager-assets-maintenance.service.js';

@ApiTags('Manager Assets - Maintenance')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/assets/maintenance')
export class ManagerAssetsMaintenanceQueryController {
  constructor(private readonly service: ManagerAssetsMaintenanceService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List asset maintenance tickets and logs' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listLogs(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerAssetsMaintenanceQueryDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceDomain[]>> {
    return this.service.listLogs(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export asset maintenance logs as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerAssetsMaintenanceQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }
}

@ApiTags('Manager Assets - Maintenance')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/assets/maintenance')
export class ManagerAssetsMaintenanceCommandController {
  constructor(private readonly service: ManagerAssetsMaintenanceService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Report an asset issue and mark asset under maintenance' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createLog(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: CreateManagerAssetMaintenanceDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceDomain>> {
    return this.service.createLog(gymId, dto);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update maintenance log status, link expense, and restore asset to WORKING when completed' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updateStatus(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateManagerAssetMaintenanceStatusDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceDomain>> {
    return this.service.updateStatus(gymId, id, dto);
  }
}
