// RESPONSIBILITY: Query controller for listing member discount coupons with RAG projection (Rule 48).
// FLOW: HTTP request -> AdminMembersCouponsQueryController -> AdminMembersCouponsService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_MEMBERS_COUPONS_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-constants/admin-members-coupons.constants.js';
import { AdminMembersCouponsListQueryDto } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-dto/admin-members-coupons.dto.js';
import { mapAdminMembersCouponsListToRag } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons-rag.mapper.js';
import { AdminMembersCouponsService } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-services/admin-members-coupons.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminMembersCouponDomain,
  AdminMembersCouponsKpisDomain,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';

@ApiTags('Admin Members - Coupons')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:members-coupons')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/members/coupons')
export class AdminMembersCouponsQueryController {
  constructor(private readonly service: AdminMembersCouponsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_COUPONS_RATE_TIER)
  @ApiOperation({ summary: 'List discount coupons for tenant' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Coupons listed' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'branchApplicability', required: false })
  async listCoupons(
    @AdminTenantId() libraryId?: string,
    @Query() query: AdminMembersCouponsListQueryDto = new AdminMembersCouponsListQueryDto(),
  ): Promise<ApiSuccess<AdminMembersCouponDomain[]> | unknown> {
    const res = await this.service.listCoupons(libraryId, query.status, query.page, query.limit, query.search, query.branchApplicability);
    return query.format === 'rag' ? mapAdminMembersCouponsListToRag(res) : res;
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_COUPONS_RATE_TIER)
  @ApiOperation({ summary: 'Get coupon KPI summary evaluated against tenant timezone expiry' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false, description: 'Optional branch UUID scoping branch-applicable coupons' })
  @ApiQuery({ name: 'branchApplicability', required: false, description: 'Optional branch name filter when branchId is omitted' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Coupon KPI summary retrieved' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid branchId or tenant context' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  getKpis(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
    @Query('branchApplicability') branchApplicability?: string,
  ): Promise<ApiSuccess<AdminMembersCouponsKpisDomain>> {
    return this.service.getKpis(libraryId, resolveAuthorizedBranchId(tenantContext, branchId), branchApplicability);
  }
}
