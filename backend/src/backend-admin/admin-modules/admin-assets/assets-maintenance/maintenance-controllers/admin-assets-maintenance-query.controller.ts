// RESPONSIBILITY: Read-only query controller for tenant-wide branch asset maintenance tickets and KPIs.
// FLOW: HTTP request -> AdminAssetsMaintenanceQueryController -> AdminAssetsMaintenanceService -> ApiSuccess

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import {
  AdminTenantId,
  AdminTenantScope,
  resolveAuthorizedBranchId,
  type AdminTenantContext,
} from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';

import { ADMIN_ASSETS_MAINTENANCE_RATE_TIER } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-constants/admin-assets-maintenance.constants.js';
import {
  AdminAssetsMaintenanceKpiQueryDto,
  AdminAssetsMaintenanceListQueryDto,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-dto/admin-assets-maintenance.dto.js';
import { AdminAssetsMaintenanceService } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-services/admin-assets-maintenance.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminAssetMaintenanceKpisDomain,
  AdminAssetMaintenanceLogDomain,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-domain/admin-assets-maintenance.domain.js';

@ApiTags('Admin Assets - Maintenance')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:assets-register')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/assets/maintenance')
export class AdminAssetsMaintenanceQueryController {
  constructor(private readonly service: AdminAssetsMaintenanceService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_MAINTENANCE_RATE_TIER)
  @ApiOperation({ summary: 'List read-only branch asset maintenance tickets logged by managers' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiQuery({ name: 'maintenanceType', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated maintenance logs returned' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async listLogs(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminAssetsMaintenanceListQueryDto,
  ): Promise<ApiSuccess<AdminAssetMaintenanceLogDomain[]>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    return this.service.listLogs(
      libraryId,
      authorizedBranchId,
      query?.status,
      query?.priority,
      query?.maintenanceType,
      query?.search,
      query?.page,
      query?.limit,
    );
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_MAINTENANCE_RATE_TIER)
  @ApiOperation({ summary: 'Get aggregated asset maintenance KPI summary across authorized branches' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Maintenance KPI summary returned' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async getKpis(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminAssetsMaintenanceKpiQueryDto,
  ): Promise<ApiSuccess<AdminAssetMaintenanceKpisDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    return this.service.getKpis(libraryId, authorizedBranchId);
  }
}
