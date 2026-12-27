// RESPONSIBILITY: Query controller for manager asset maintenance logs (Rules 9, 12, 48, 83, 116, 117).
// FLOW: HTTP GET -> ManagerAssetsMaintenanceQueryController -> Service -> ApiSuccess | RAG projection

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { CorePlanCapabilityGuard } from '@/core/feature-governance/core-plan-capability.guard.js';
import { RequirePlanCapability } from '@/core/feature-governance/core-require-plan-capability.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_ASSETS_MAINTENANCE_RATE_TIERS } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';
import { ManagerAssetsMaintenanceQueryDto } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-dto/manager-assets-maintenance.dto.js';
import { mapManagerAssetsMaintenanceListToRag } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-mappers/manager-assets-maintenance-rag.mapper.js';
import { ManagerAssetsMaintenanceService } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-services/manager-assets-maintenance.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerAssetMaintenanceDomain } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-domain/manager-assets-maintenance.domain.js';
import type {
  ManagerAssetMaintenanceActorContext,
  ManagerAssetMaintenanceExportResult,
  ManagerAssetMaintenanceKpisResult,
  ManagerAssetOptionItem,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-types/manager-assets-maintenance.types.js';

interface ManagerQueryRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractActor(req?: ManagerQueryRequest): ManagerAssetMaintenanceActorContext {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    roles: req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined),
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Assets - Maintenance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:assets-maintenance')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/assets/maintenance')
export class ManagerAssetsMaintenanceQueryController {
  constructor(private readonly service: ManagerAssetsMaintenanceService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List asset maintenance tickets and logs' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated maintenance logs' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async listLogs(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerAssetsMaintenanceQueryDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceDomain[]> | unknown> {
    const res = await this.service.listLogs(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAssetsMaintenanceListToRag(res) : res;
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get SQL-aggregated KPI summary for branch asset maintenance logs' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Aggregated maintenance KPIs' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async getKpis(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerAssetsMaintenanceQueryDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceKpisResult> | unknown> {
    const res = await this.service.getKpis(libraryId, query.branchId, extractActor(req));
    return query.format === 'rag' ? mapManagerAssetsMaintenanceListToRag(res) : res;
  }

  @Get('asset-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch asset options for creating maintenance tickets' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Asset dropdown options' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async listAssetOptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerAssetsMaintenanceQueryDto,
  ): Promise<ApiSuccess<ManagerAssetOptionItem[]> | unknown> {
    const res = await this.service.listAssetOptions(libraryId, query.branchId, extractActor(req));
    return query.format === 'rag' ? mapManagerAssetsMaintenanceListToRag(res) : res;
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.EXPORT)
  @ApiOperation({ summary: 'Export asset maintenance logs as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'CSV export payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerAssetsMaintenanceQueryDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceExportResult> | unknown> {
    const res = await this.service.exportCsv(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAssetsMaintenanceListToRag(res) : res;
  }
}
