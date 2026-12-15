// RESPONSIBILITY: Query & Command controllers for manager asset maintenance logs (Rule 48).
// FLOW: HTTP request -> ManagerAssetsMaintenanceQueryController -> ManagerAssetsMaintenanceService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerAssetsMaintenanceListToRag } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-mappers/manager-assets-maintenance-rag.mapper.js';
import { MANAGER_ASSETS_MAINTENANCE_RATE_TIERS } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';
import { ManagerAssetsMaintenanceQueryDto } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-dto/manager-assets-maintenance.dto.js';
import { ManagerAssetsMaintenanceService } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-services/manager-assets-maintenance.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAssetMaintenanceDomain } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-domain/manager-assets-maintenance.domain.js';

@ApiTags('Manager Assets - Maintenance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/assets/maintenance')
export class ManagerAssetsMaintenanceQueryController {
  constructor(private readonly service: ManagerAssetsMaintenanceService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List asset maintenance tickets and logs' })
  async listLogs(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAssetsMaintenanceQueryDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceDomain[]> | unknown> {
    const res = await this.service.listLogs(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerAssetsMaintenanceListToRag(res.data);
    }
    return res;
  }

  @Get('asset-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch asset options for creating maintenance tickets' })
  listAssetOptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAssetsMaintenanceQueryDto,
  ) {
    return this.service.listAssetOptions(libraryId, query.branchId);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export asset maintenance logs as CSV' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAssetsMaintenanceQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }
}
