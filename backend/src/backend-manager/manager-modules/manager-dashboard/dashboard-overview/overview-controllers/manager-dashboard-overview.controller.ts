// RESPONSIBILITY: Query controller for manager dashboard overview (Rule 48).
// FLOW: HTTP request -> ManagerDashboardOverviewQueryController -> ManagerDashboardOverviewService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerDashboardOverviewListToRag } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview-rag.mapper.js';
import { MANAGER_DASHBOARD_OVERVIEW_RATE_TIER } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants.js';
import { ManagerDashboardOverviewQueryDto } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-dto/manager-dashboard-overview.dto.js';
import { ManagerDashboardOverviewService } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-services/manager-dashboard-overview.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerDashboardOverviewDomain } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain.js';

@ApiTags('Manager Dashboard - Overview')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller(['api/v1/manager/dashboard/overview', 'api/v1/manager/overview', 'api/v1/manager/dashboard'])
export class ManagerDashboardOverviewQueryController {
  constructor(private readonly service: ManagerDashboardOverviewService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard overview (KPIs, seat map, action items, recent admissions & enquiries)' })
  async getOverview(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain> | unknown> {
    const res = await this.service.getOverview(libraryId, query.branchId, {
      timeRange: query.timeRange,
      startDate: query.startDate,
      endDate: query.endDate,
    });
    if (query.format === 'rag') {
      return mapManagerDashboardOverviewListToRag([res.data]);
    }
    return res;
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard KPI cards' })
  getKpis(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.service.getOverview(libraryId, query.branchId, {
      timeRange: query.timeRange,
      startDate: query.startDate,
      endDate: query.endDate,
    });
  }

  @Get('recent-activity')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard recent admissions and enquiries' })
  getRecentActivity(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.service.getOverview(libraryId, query.branchId, {
      timeRange: query.timeRange,
      startDate: query.startDate,
      endDate: query.endDate,
    });
  }

  @Get('occupancy-summary')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard seat occupancy summary' })
  getOccupancySummary(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.service.getOverview(libraryId, query.branchId, {
      timeRange: query.timeRange,
      startDate: query.startDate,
      endDate: query.endDate,
    });
  }

  @Get('quick-stats')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard quick action stats' })
  getQuickStats(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.service.getOverview(libraryId, query.branchId, {
      timeRange: query.timeRange,
      startDate: query.startDate,
      endDate: query.endDate,
    });
  }
}
