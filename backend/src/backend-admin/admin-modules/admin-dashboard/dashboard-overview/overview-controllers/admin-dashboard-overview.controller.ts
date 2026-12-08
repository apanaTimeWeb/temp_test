// RESPONSIBILITY: Query controller for dashboard overview (Rule 48).
import { Controller, Get, Headers, HttpCode, HttpStatus, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_DASHBOARD_OVERVIEW_RATE_TIER } from '../overview-constants/admin-dashboard-overview.constants.ts';
import type { AdminDashboardOverviewDomain } from '../overview-domain/admin-dashboard-overview.domain.ts';
import { AdminDashboardOverviewService } from '../overview-services/admin-dashboard-overview.service.ts';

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
