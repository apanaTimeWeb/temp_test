// RESPONSIBILITY: Thin query controller for member subscriptions with verified actor scope, Swagger, and envelope RAG.
// FLOW: HTTP GET -> ManagerFinanceSubscriptionsQueryController -> ManagerFinanceSubscriptionsService -> ApiSuccess envelope

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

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
import { MANAGER_SUBSCRIPTIONS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';
import { ManagerFinanceSubscriptionsQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-dto/manager-finance-subscriptions.dto.js';
import { mapManagerFinanceSubscriptionsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-mappers/manager-finance-subscriptions-rag.mapper.js';
import { ManagerFinanceSubscriptionsService } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-services/manager-finance-subscriptions.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceSubscriptionDomain } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-domain/manager-finance-subscriptions.domain.js';
import type {
  ManagerSubscriptionActorContext,
  ManagerSubscriptionOptionsDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-types/manager-finance-subscriptions.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerSubscriptionActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Finance - Subscriptions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:finance-subscriptions')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/subscriptions')
export class ManagerFinanceSubscriptionsQueryController {
  constructor(private readonly service: ManagerFinanceSubscriptionsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member subscription records' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated subscriptions envelope (or RAG projection)' })
  async listSubscriptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinanceSubscriptionsQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain[]> | unknown> {
    const result = await this.service.listSubscriptions(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerFinanceSubscriptionsListToRag(result);
    }
    return result;
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export member subscriptions as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Formula-safe CSV export payload' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinanceSubscriptionsQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query, extractVerifiedActor(req));
  }

  @Get('options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active branch-scoped membership plans and shifts for subscription upgrades' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active plan and shift options envelope' })
  listOptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Query('branchId') branchId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSubscriptionOptionsDomain>> {
    return this.service.listOptions(libraryId, branchId, extractVerifiedActor(req));
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SUBSCRIPTIONS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get single member subscription detail' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Subscription detail envelope' })
  getSubscriptionById(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    return this.service.getSubscriptionById(libraryId, id, extractVerifiedActor(req));
  }
}
