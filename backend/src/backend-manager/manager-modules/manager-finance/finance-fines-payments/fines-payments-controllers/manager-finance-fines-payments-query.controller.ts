// RESPONSIBILITY: Thin query controller for manager fines with verified actor scope, Swagger, and envelope RAG (Rule 48, 117).
// FLOW: HTTP GET -> ManagerFinanceFinesPaymentsQueryController -> ManagerFinanceFinesPaymentsService -> ApiSuccess envelope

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
import { MANAGER_FINES_PAYMENTS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-constants/manager-finance-fines-payments.constants.js';
import { ManagerFinesPaymentsQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-dto/manager-finance-fines-payments.dto.js';
import { mapManagerFinanceFinesPaymentsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-mappers/manager-finance-fines-payments-rag.mapper.js';
import { ManagerFinanceFinesPaymentsService } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-services/manager-finance-fines-payments.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceFineDomain } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-domain/manager-finance-fines-payments.domain.js';
import type { ManagerFinesKpisResult } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-kpi.helper.js';
import type { ManagerFinesActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-types/manager-finance-fines-payments.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerFinesActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Finance - Fines & Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:finance-fines-payments')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/fines-payments')
export class ManagerFinanceFinesPaymentsQueryController {
  constructor(private readonly service: ManagerFinanceFinesPaymentsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member fines and payment statuses' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated fines list envelope (or RAG projection)' })
  async listFines(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinesPaymentsQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceFineDomain[]> | unknown> {
    const res = await this.service.listFines(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerFinanceFinesPaymentsListToRag(res);
    }
    return res;
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get full-scope time-horizon KPIs and tab counts for fines & payments' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Full-scope KPI totals (minor units) and tab counts' })
  getKpis(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinesPaymentsQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinesKpisResult>> {
    return this.service.getKpis(libraryId, query, extractVerifiedActor(req));
  }

  @Get('payments')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List all member payment receipts (admissions, renewals, collect fee, fines)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Branch-scoped payment receipts ledger' })
  async listPaymentsLedger(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinesPaymentsQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<unknown> {
    const result = await this.service.listPaymentsLedger(libraryId, query, extractVerifiedActor(req));
    return query.format === 'rag' ? mapManagerFinanceFinesPaymentsListToRag(result) : result;
  }

  @Get('members')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch members eligible for issuing a manual fine' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Member candidates list' })
  listMemberCandidates(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinesPaymentsQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<Array<{ id: string; name: string; smartId: string; status: string }>>> {
    return this.service.listMemberCandidates(libraryId, query, extractVerifiedActor(req));
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_FINES_PAYMENTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export fines ledger as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Formula-safe CSV export payload' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinesPaymentsQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query, extractVerifiedActor(req));
  }
}
