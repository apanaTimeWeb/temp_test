// RESPONSIBILITY: Query controller for dashboard overview (Rule 48).
// FLOW: HTTP request -> AdminDashboardOverviewQueryController -> AdminDashboardOverviewService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminDashboardOverviewListToRag } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-mappers/admin-dashboard-overview-rag.mapper.js';
import { ADMIN_DASHBOARD_OVERVIEW_RATE_TIER } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants.js';
import {
  AdminDashboardBranchSummaryQueryDto,
  AdminDashboardOverviewQueryDto,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-dto/admin-dashboard-overview.dto.js';
import { AdminDashboardOverviewService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-services/admin-dashboard-overview.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminDashboardOverviewDomain } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-domain/admin-dashboard-overview.domain.js';

@ApiTags('Admin Dashboard - Overview')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/dashboard/overview')
export class AdminDashboardOverviewQueryController {
  constructor(private readonly service: AdminDashboardOverviewService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get aggregated real-time Admin dashboard overview KPIs' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'range', required: false })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'format', required: false })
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
    );
    if (query.format === 'rag') {
      return mapAdminDashboardOverviewListToRag([res.data]);
    }
    return res;
  }

  @Get('branch-summary')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get branch leaderboard summary for dashboard overview' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'range', required: false, enum: ['today', 'this_week', 'this_month', 'thisMonth', 'last3Months', 'thisYear', 'custom'] })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  getBranchSummary(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminDashboardBranchSummaryQueryDto = new AdminDashboardBranchSummaryQueryDto(),
  ): Promise<ApiSuccess<unknown>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    return this.service.getBranchSummary(
      libraryId,
      query.range,
      authorizedBranchId,
      query.startDate,
      query.endDate,
    );
  }
}
