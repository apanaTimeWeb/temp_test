// RESPONSIBILITY: Thin query controller for referral bonuses with actor scope, Swagger, and envelope RAG.
// FLOW: HTTP GET -> ManagerMembersReferralBonusQueryController -> ManagerMembersReferralBonusService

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
import { MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-constants/manager-members-referral-bonus.constants.js';
import { ManagerReferralBonusListQueryDto } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-dto/manager-members-referral-bonus.dto.js';
import { mapManagerMembersReferralBonusListToRag } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-mappers/manager-members-referral-bonus-rag.mapper.js';
import { ManagerMembersReferralBonusService } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-services/manager-members-referral-bonus.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerReferralBonusDomain } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-domain/manager-members-referral-bonus.domain.js';
import type {
  ManagerReferralActorContext,
  ManagerReferralMemberOption,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-types/manager-members-referral-bonus.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerReferralActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Members - Referral Bonus')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:members-referral-bonus')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/referral-bonus')
export class ManagerMembersReferralBonusQueryController {
  constructor(private readonly service: ManagerMembersReferralBonusService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List referral bonus records for members' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated referrals envelope (or PII-free RAG projection)' })
  async listReferrals(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerReferralBonusListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerReferralBonusDomain[]> | unknown> {
    const result = await this.service.listReferrals(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerMembersReferralBonusListToRag(result);
    }
    return result;
  }

  @Get('member-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch members eligible for referral credits' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Eligible branch members envelope' })
  async listMemberOptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerReferralBonusListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerReferralMemberOption[]> | unknown> {
    const result = await this.service.listMemberOptions(libraryId, query.branchId, extractVerifiedActor(req), query.search);
    return query.format === 'rag' ? mapManagerMembersReferralBonusListToRag(result) : result;
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export referral bonus ledger as bounded formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Formula-safe CSV export envelope' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerReferralBonusListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query, extractVerifiedActor(req));
  }
}
