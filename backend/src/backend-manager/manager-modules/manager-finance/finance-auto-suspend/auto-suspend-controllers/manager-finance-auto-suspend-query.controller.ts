// RESPONSIBILITY: Thin query controller for finance auto-suspend with verified actor context and RAG envelope projection (Rule 48, 117).
// FLOW: HTTP GET -> ManagerFinanceAutoSuspendQueryController -> ManagerFinanceAutoSuspendService -> ApiResponse envelope

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { CorePlanCapabilityGuard } from '@/core/feature-governance/core-plan-capability.guard.js';
import { RequirePlanCapability } from '@/core/feature-governance/core-require-plan-capability.decorator.js';
import { MANAGER_AUTO_SUSPEND_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-constants/manager-finance-auto-suspend.constants.js';
import { ManagerAutoSuspendQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-dto/manager-finance-auto-suspend.dto.js';
import { mapManagerFinanceAutoSuspendListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-mappers/manager-finance-auto-suspend-rag.mapper.js';
import { ManagerFinanceAutoSuspendService } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-services/manager-finance-auto-suspend.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceAutoSuspendListPayloadDomain } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-domain/manager-finance-auto-suspend.domain.js';
import type {
  ManagerAutoSuspendActorContext,
  ManagerAutoSuspendCsvResult,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-types/manager-finance-auto-suspend.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractActor(req: AuthenticatedRequest): ManagerAutoSuspendActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Finance - Auto Suspend')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:finance-auto-suspend')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/auto-suspend')
export class ManagerFinanceAutoSuspendQueryController {
  constructor(private readonly service: ManagerFinanceAutoSuspendService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_AUTO_SUSPEND_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List members flagged for auto-suspend or currently suspended' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated auto-suspend queue envelope' })
  async listQueue(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAutoSuspendQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendListPayloadDomain> | unknown> {
    const res = await this.service.listQueue(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerFinanceAutoSuspendListToRag(res) : res;
  }

  @Get('shifts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_AUTO_SUSPEND_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active branch shifts for auto-suspend filtering' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active branch shifts list' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  listShifts(
    @ManagerTenantId() libraryId: string | undefined,
    @Query('branchId') branchId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<Array<{ id: string; name: string; startTime: string; endTime: string }>>> {
    return this.service.listBranchShifts(libraryId, branchId, extractActor(req));
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_AUTO_SUSPEND_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export auto-suspend queue as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'CSV export payload envelope' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAutoSuspendQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerAutoSuspendCsvResult>> {
    return this.service.exportCsv(libraryId, query, extractActor(req));
  }
}
