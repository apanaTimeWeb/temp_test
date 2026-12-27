// RESPONSIBILITY: Thin query controller for payment promises with verified actor scope, Swagger, and envelope RAG (Rule 48, 117).
// FLOW: HTTP GET -> ManagerFinancePaymentPromisesQueryController -> ManagerFinancePaymentPromisesService -> ApiSuccess envelope

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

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
import { MANAGER_PAYMENT_PROMISES_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-constants/manager-finance-payment-promises.constants.js';
import { ManagerPaymentPromisesQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-dto/manager-finance-payment-promises.dto.js';
import { mapManagerFinancePaymentPromisesListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-mappers/manager-finance-payment-promises-rag.mapper.js';
import { ManagerFinancePaymentPromisesService } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-services/manager-finance-payment-promises.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerFinancePaymentPromiseCandidateDomain,
  ManagerFinancePaymentPromiseDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-domain/manager-finance-payment-promises.domain.js';
import type { ManagerPtpActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-types/manager-finance-payment-promises.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerPtpActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Finance - Payment Promises')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:finance-payment-promises')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/payment-promises')
export class ManagerFinancePaymentPromisesQueryController {
  constructor(private readonly service: ManagerFinancePaymentPromisesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_PAYMENT_PROMISES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member payment promises (PTPs)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated payment promises envelope (or RAG projection)' })
  async listPromises(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerPaymentPromisesQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain[]> | unknown> {
    const result = await this.service.listPromises(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerFinancePaymentPromisesListToRag(result);
    }
    return result;
  }

  @Get('members')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_PAYMENT_PROMISES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List library members available for payment commitment creation' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Branch-scoped member candidates list' })
  async listMembers(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerPaymentPromisesQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseCandidateDomain[]> | unknown> {
    const result = await this.service.listMemberCandidates(libraryId, extractVerifiedActor(req), query.search);
    return query.format === 'rag' ? mapManagerFinancePaymentPromisesListToRag(result) : result;
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_PAYMENT_PROMISES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export payment promises ledger as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Formula-safe CSV export payload' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerPaymentPromisesQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query, extractVerifiedActor(req));
  }
}
