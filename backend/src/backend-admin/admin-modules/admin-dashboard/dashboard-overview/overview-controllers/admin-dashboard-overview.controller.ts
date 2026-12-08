// RESPONSIBILITY: Query controller for dashboard overview (Rule 48).
import { Controller, Get, Headers, HttpCode, HttpStatus, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_DASHBOARD_OVERVIEW_RATE_TIER } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants.js';
import type { AdminDashboardOverviewDomain } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-domain/admin-dashboard-overview.domain.js';
import { AdminDashboardOverviewService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-services/admin-dashboard-overview.service.js';

@ApiTags('Admin Dashboard - Overview')
@Controller('api/v1/admin/dashboard/overview')
export class AdminDashboardOverviewQueryController {
  constructor(private readonly service: AdminDashboardOverviewService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get aggregated real-time Admin dashboard overview KPIs' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  getOverview(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminDashboardOverviewDomain>> {
    return this.service.getOverview(gymId, branchId);
  }
}
