// RESPONSIBILITY: Thin query controller for security deposits with verified actor scope, Swagger, and envelope RAG (Rule 48, 117).
// FLOW: HTTP GET -> ManagerFinanceSecurityDepositsQueryController -> ManagerFinanceSecurityDepositsService -> ApiSuccess envelope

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
import { MANAGER_SECURITY_DEPOSITS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-constants/manager-finance-security-deposits.constants.js';
import { ManagerSecurityDepositsQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-dto/manager-finance-security-deposits.dto.js';
import { mapManagerFinanceSecurityDepositsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-mappers/manager-finance-security-deposits-rag.mapper.js';
import { ManagerFinanceSecurityDepositsService } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-services/manager-finance-security-deposits.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceSecurityDepositDomain } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-domain/manager-finance-security-deposits.domain.js';
import type { ManagerDepositActorContext, ManagerDepositMemberOption } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-types/manager-finance-security-deposits.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerDepositActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Finance - Security Deposits')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:finance-security-deposits')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/security-deposits')
export class ManagerFinanceSecurityDepositsQueryController {
  constructor(private readonly service: ManagerFinanceSecurityDepositsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_DEPOSITS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member security deposits and refund balances' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated security deposits envelope (or RAG projection)' })
  async listDeposits(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSecurityDepositsQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain[]> | unknown> {
    const result = await this.service.listDeposits(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerFinanceSecurityDepositsListToRag(result);
    }
    return result;
  }

  @Get('members')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_DEPOSITS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active branch-scoped members for collecting a security deposit' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Member options envelope' })
  listMembers(
    @ManagerTenantId() libraryId: string | undefined,
    @Query('search') search: string | undefined,
    @Query('branchId') branchId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerDepositMemberOption[]>> {
    return this.service.listMemberOptions(libraryId, search, branchId, extractVerifiedActor(req));
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_DEPOSITS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export security deposits ledger as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Formula-safe CSV export payload' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSecurityDepositsQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query, extractVerifiedActor(req));
  }
}
