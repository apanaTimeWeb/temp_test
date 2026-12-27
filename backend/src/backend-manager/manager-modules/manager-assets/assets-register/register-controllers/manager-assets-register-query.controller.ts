// RESPONSIBILITY: Query controller for manager branch asset register (Rules 9, 12, 48, 83, 116, 117).
// FLOW: HTTP GET -> ManagerAssetsRegisterQueryController -> Service -> ApiSuccess | RAG projection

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

import { MANAGER_ASSETS_REGISTER_RATE_TIERS } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';
import { ManagerAssetsRegisterQueryDto } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-dto/manager-assets-register.dto.js';
import { mapManagerAssetsRegisterListToRag } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-mappers/manager-assets-register-rag.mapper.js';
import { ManagerAssetsRegisterService } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-services/manager-assets-register.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerAssetRegisterDomain } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-domain/manager-assets-register.domain.js';
import type {
  ManagerAssetRegisterActorContext,
  ManagerAssetRegisterExportResult,
  ManagerAssetRegisterKpisResult,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-types/manager-assets-register.types.js';

interface ManagerQueryRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractActor(req?: ManagerQueryRequest): ManagerAssetRegisterActorContext {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    roles: req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined),
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Assets - Register')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:assets-register')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/assets/register')
export class ManagerAssetsRegisterQueryController {
  constructor(private readonly service: ManagerAssetsRegisterService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_REGISTER_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch assets in register' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated assets list' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async listAssets(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerAssetsRegisterQueryDto,
  ): Promise<ApiSuccess<ManagerAssetRegisterDomain[]> | unknown> {
    const res = await this.service.listAssets(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAssetsRegisterListToRag(res) : res;
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_REGISTER_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get SQL-aggregated KPI summary for branch assets register' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Aggregated asset KPIs' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async getKpis(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerAssetsRegisterQueryDto,
  ): Promise<ApiSuccess<ManagerAssetRegisterKpisResult> | unknown> {
    const res = await this.service.getKpis(libraryId, query.branchId, extractActor(req));
    return query.format === 'rag' ? mapManagerAssetsRegisterListToRag(res) : res;
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_REGISTER_RATE_TIERS.EXPORT)
  @ApiOperation({ summary: 'Export branch asset register as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'CSV export payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerAssetsRegisterQueryDto,
  ): Promise<ApiSuccess<ManagerAssetRegisterExportResult> | unknown> {
    const res = await this.service.exportCsv(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAssetsRegisterListToRag(res) : res;
  }
}
