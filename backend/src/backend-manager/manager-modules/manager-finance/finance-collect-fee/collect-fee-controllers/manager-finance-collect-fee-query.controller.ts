// RESPONSIBILITY: Thin query controller for manager fee collection with verified actor scope, Swagger, and RAG projection (Rule 48, 117).
// FLOW: HTTP GET -> ManagerFinanceCollectFeeQueryController -> ManagerFinanceCollectFeeService -> ApiSuccess envelope

import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Query,
  Req,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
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
import { MANAGER_COLLECT_FEE_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';
import {
  ManagerCollectFeeLookupQueryDto,
  ManagerCollectFeeValidateCouponQueryDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-dto/manager-finance-collect-fee.dto.js';
import { mapManagerFinanceCollectFeeListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-mappers/manager-finance-collect-fee-rag.mapper.js';
import { ManagerFinanceCollectFeeService } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-services/manager-finance-collect-fee.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerCollectFeeCouponValidationDomain,
  ManagerCollectFeeLookupItemDomain,
  ManagerCollectFeeStudentPlanDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';
import type { ManagerCollectFeeActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-types/manager-finance-collect-fee.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerCollectFeeActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Finance - Collect Fee')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:finance-collect-fee')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/collect-fee')
export class ManagerFinanceCollectFeeQueryController {
  constructor(private readonly service: ManagerFinanceCollectFeeService) {}

  @Get('lookup')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Lookup students by name, phone, or smartId for fee collection' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated student lookup envelope (or RAG projection)' })
  async lookupStudents(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerCollectFeeLookupQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerCollectFeeLookupItemDomain[]> | unknown> {
    const res = await this.service.lookupStudents(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerFinanceCollectFeeListToRag(res);
    }
    return res;
  }

  @Get('student/:studentId/plan')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get active plan and pending due fee for a student' })
  @ApiParam({ name: 'studentId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Student active plan and due balance envelope' })
  getStudentPlan(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('studentId', new ParseUUIDPipe()) studentId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerCollectFeeStudentPlanDomain>> {
    return this.service.getStudentPlan(libraryId, studentId, extractVerifiedActor(req));
  }

  @Get('payment-modes')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List supported fee collection payment modes' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Live PG payment modes list envelope' })
  getPaymentModes(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): ApiSuccess<readonly string[]> {
    return this.service.getPaymentModes(libraryId, extractVerifiedActor(req));
  }

  @Get('coupons/validate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COLLECT_FEE_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Validate an active discount coupon for the selected library/branch and fee amount' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Validated coupon discount preview envelope' })
  validateCoupon(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerCollectFeeValidateCouponQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerCollectFeeCouponValidationDomain>> {
    return this.service.validateCoupon(libraryId, query, extractVerifiedActor(req));
  }
}
