// RESPONSIBILITY: Query controller for membership plans and pricing rules (Rule 48).
// FLOW: HTTP request -> AdminMembersPlansQueryController -> AdminMembersPlansService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_MEMBERS_PLANS_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-constants/admin-members-plans.constants.js';
import { AdminMembersPlansListQueryDto } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-dto/admin-members-plans.dto.js';
import { mapAdminMembersPlansListToRag } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans-rag.mapper.js';
import { AdminMembersPlansService } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-services/admin-members-plans.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminMembersPlanDomain,
  AdminMembersPlanShiftOptionDomain,
  AdminMembersPlansKpisDomain,
  AdminMembersPricingRulesDomain,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';

@ApiTags('Admin Members - Plans')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:members-plans')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/members/plans')
export class AdminMembersPlansQueryController {
  constructor(private readonly service: AdminMembersPlansService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'List membership plans for tenant' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Read-only tenant header; rejected with 403 unless matching verified JWT libraryId' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Membership plans listed' })
  @ApiQuery({ name: 'status', required: false, enum: ['ACTIVE', 'INACTIVE'] })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  async listPlans(
    @AdminTenantId() libraryId?: string,
    @Query() query: AdminMembersPlansListQueryDto = new AdminMembersPlansListQueryDto(),
  ): Promise<ApiSuccess<AdminMembersPlanDomain[]> | unknown> {
    const res = await this.service.listPlans(libraryId, query.status, query.page, query.limit, query.search);
    return query.format === 'rag' ? mapAdminMembersPlansListToRag(res) : res;
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'Get membership plans KPI summary for tenant' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Read-only tenant header; rejected with 403 unless matching verified JWT libraryId' })
  @ApiQuery({ name: 'branchId', required: false, description: 'Optional branch UUID scoping totalSubscribers' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Membership plan KPIs retrieved' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid branchId or tenant context' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  getKpis(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminMembersPlansKpisDomain>> {
    return this.service.getKpis(libraryId, resolveAuthorizedBranchId(tenantContext, branchId));
  }

  @Get('pricing-rules')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'Get shift multiplier & tenure discount pricing rules for tenant' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Read-only tenant header; rejected with 403 unless matching verified JWT libraryId' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Pricing rules retrieved' })
  getPricingRules(@AdminTenantId() libraryId?: string): Promise<ApiSuccess<AdminMembersPricingRulesDomain | null>> {
    return this.service.getPricingRules(libraryId);
  }

  @Get('shifts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_PLANS_RATE_TIER)
  @ApiOperation({ summary: 'List active tenant shifts for membership plan shift binding' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Read-only tenant header; rejected with 403 unless matching verified JWT libraryId' })
  @ApiQuery({ name: 'branchId', required: false, description: 'Optional branch UUID filter' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active shift options listed' })
  listShiftOptions(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminMembersPlanShiftOptionDomain[]>> {
    return this.service.listShiftOptions(libraryId, resolveAuthorizedBranchId(tenantContext, branchId));
  }
}
