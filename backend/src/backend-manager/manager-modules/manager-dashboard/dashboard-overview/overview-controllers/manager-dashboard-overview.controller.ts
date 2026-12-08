// RESPONSIBILITY: Query controller for manager dashboard overview (Rule 48).
import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_DASHBOARD_OVERVIEW_RATE_TIER } from '../overview-constants/manager-dashboard-overview.constants.ts';
import type { ManagerDashboardOverviewDomain } from '../overview-domain/manager-dashboard-overview.domain.ts';
import { ManagerDashboardOverviewQueryDto } from '../overview-dto/manager-dashboard-overview.dto.ts';
import { ManagerDashboardOverviewService } from '../overview-services/manager-dashboard-overview.service.ts';

@ApiTags('Manager Dashboard - Overview')
@Controller(['api/v1/manager/dashboard/overview', 'api/v1/manager/overview', 'api/v1/manager/dashboard'])
export class ManagerDashboardOverviewQueryController {
  constructor(private readonly service: ManagerDashboardOverviewService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard overview (KPIs, seat map, action items, recent admissions & enquiries)' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getOverview(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.service.getOverview(gymId, query.branchId);
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard KPI cards' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getKpis(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.service.getOverview(gymId, query.branchId);
  }

  @Get('recent-activity')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard recent admissions and enquiries' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getRecentActivity(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.service.getOverview(gymId, query.branchId);
  }

  @Get('occupancy-summary')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard seat occupancy summary' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getOccupancySummary(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.service.getOverview(gymId, query.branchId);
  }

  @Get('quick-stats')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard quick action stats' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getQuickStats(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain>> {
    return this.service.getOverview(gymId, query.branchId);
  }
}
