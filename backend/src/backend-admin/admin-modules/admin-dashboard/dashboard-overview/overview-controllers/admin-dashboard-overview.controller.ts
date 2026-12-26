// RESPONSIBILITY: Thin query controller for dashboard overview KPIs and branch leaderboard with RAG projection.
// FLOW: HTTP request -> AdminDashboardOverviewQueryController -> service -> ApiSuccess / RAG

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import {
  AdminTenantId,
  AdminTenantScope,
  resolveAuthorizedBranchId,
  type AdminTenantContext,
} from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';

import {
  ADMIN_DASHBOARD_FORMAT_VALUES,
  ADMIN_DASHBOARD_OVERVIEW_RATE_TIER,
  ADMIN_DASHBOARD_RANGE_VALUES,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants.js';
import {
  AdminDashboardBranchSummaryQueryDto,
  AdminDashboardOverviewQueryDto,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-dto/admin-dashboard-overview.dto.js';
import { mapAdminDashboardOverviewListToRag } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-mappers/admin-dashboard-overview-rag.mapper.js';
import { AdminDashboardOverviewService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-services/admin-dashboard-overview.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminDashboardOverviewDomain } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-domain/admin-dashboard-overview.domain.js';
import type { AdminDashboardBranchSummaryResult } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types.js';

@ApiTags('Admin Dashboard - Overview')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:dashboard-overview')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/dashboard/overview')
export class AdminDashboardOverviewQueryController {
  constructor(private readonly service: AdminDashboardOverviewService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get aggregated real-time Admin dashboard overview KPIs' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'range', required: false, enum: ADMIN_DASHBOARD_RANGE_VALUES })
  @ApiQuery({ name: 'startDate', required: false, description: 'Required for a custom range (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'Required for a custom range (YYYY-MM-DD)' })
  @ApiQuery({ name: 'format', required: false, enum: ADMIN_DASHBOARD_FORMAT_VALUES })
  @ApiResponse({ status: HttpStatus.OK, description: 'Dashboard overview KPIs returned' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters or date range' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or dashboard entitlement' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async getOverview(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminDashboardOverviewQueryDto = new AdminDashboardOverviewQueryDto(),
  ): Promise<ApiSuccess<AdminDashboardOverviewDomain> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    const res = await this.service.getOverview(
      libraryId,
      authorizedBranchId,
      query.range,
      query.startDate,
      query.endDate,
      tenantContext?.actorId,
    );
    if (query.format === 'rag') {
      return { ...res, format: 'rag', data: mapAdminDashboardOverviewListToRag([res.data]) };
    }
    return res;
  }

  @Get('branch-summary')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get branch leaderboard summary for dashboard overview' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'range', required: false, enum: ADMIN_DASHBOARD_RANGE_VALUES })
  @ApiQuery({ name: 'startDate', required: false, description: 'Required for a custom range (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'Required for a custom range (YYYY-MM-DD)' })
  @ApiQuery({ name: 'format', required: false, enum: ADMIN_DASHBOARD_FORMAT_VALUES })
  @ApiResponse({ status: HttpStatus.OK, description: 'Branch leaderboard summary returned' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters or date range' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or dashboard entitlement' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async getBranchSummary(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminDashboardBranchSummaryQueryDto = new AdminDashboardBranchSummaryQueryDto(),
  ): Promise<ApiSuccess<AdminDashboardBranchSummaryResult> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    const res = await this.service.getBranchSummary(
      libraryId,
      query.range,
      authorizedBranchId,
      query.startDate,
      query.endDate,
    );
    if (query.format === 'rag') {
      return { ...res, format: 'rag', data: mapAdminDashboardOverviewListToRag(res.data.branchSummary) };
    }
    return res;
  }
}
