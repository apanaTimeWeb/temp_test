// RESPONSIBILITY: Thin query controller for renewals with verified actor scope, Swagger, and envelope RAG (Rule 48, 117).
// FLOW: HTTP GET -> ManagerFinanceRenewalsQueryController -> ManagerFinanceRenewalsService -> ApiSuccess envelope

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { CorePlanCapabilityGuard } from '@/core/feature-governance/core-plan-capability.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { RequirePlanCapability } from '@/core/feature-governance/core-require-plan-capability.decorator.js';
import { MANAGER_RENEWALS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import { ManagerFinanceRenewalsListQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-dto/manager-finance-renewals.dto.js';
import { mapManagerFinanceRenewalsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals-rag.mapper.js';
import { ManagerFinanceRenewalsService } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-services/manager-finance-renewals.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceRenewalRowDomain } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';
import type { ManagerRenewalsActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerRenewalsActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Finance - Renewals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:finance-renewals')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/renewals')
export class ManagerFinanceRenewalsQueryController {
  constructor(private readonly service: ManagerFinanceRenewalsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List memberships due for renewal or already expired' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated renewals envelope (or RAG projection)' })
  async listRenewals(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinanceRenewalsListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceRenewalRowDomain[]> | unknown> {
    const result = await this.service.listRenewals(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerFinanceRenewalsListToRag(result);
    }
    return result;
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export upcoming and overdue renewals as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Formula-safe CSV export payload' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinanceRenewalsListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query, extractVerifiedActor(req));
  }

  @Get('linked-fine/:fineId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Fetch open payable balance for a linked fine during renewal checkout' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Linked fine summary envelope' })
  getLinkedFineSummary(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('fineId', new ParseUUIDPipe()) fineId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ id: string; fineType: string; remainingMinor: number; currency: string; status: string }>> {
    return this.service.getLinkedFineSummary(libraryId, fineId, extractVerifiedActor(req));
  }

  @Get('shifts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active branch shifts for renewal filtering' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active branch shifts list' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  listShifts(
    @ManagerTenantId() libraryId: string | undefined,
    @Query('branchId') branchId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<Array<{ id: string; name: string; startTime: string; endTime: string }>>> {
    return this.service.listBranchShifts(libraryId, branchId, extractVerifiedActor(req));
  }

  @Get('plans')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active membership plans for renewal checkout' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Available membership plans envelope' })
  listAvailablePlans(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<Array<{
    id: string;
    name: string;
    durationDays: number;
    priceMinor: number;
    comparePriceMinor: number | null;
    applicableShiftIds: string[];
    shiftSelectionMode: string;
    currency: string;
  }>>> {
    return this.service.listAvailablePlans(libraryId, extractVerifiedActor(req));
  }
}
