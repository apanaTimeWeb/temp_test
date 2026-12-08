// RESPONSIBILITY: Query controller for dashboard reports (Rule 48).
import { Controller, Get, Headers, HttpCode, HttpStatus, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_DASHBOARD_REPORTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-constants/admin-dashboard-reports.constants.js';
import type { AdminDashboardReportsDomain } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-domain/admin-dashboard-reports.domain.js';
import { AdminDashboardReportsService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-services/admin-dashboard-reports.service.js';

@ApiTags('Admin Dashboard - Reports')
@Controller(['api/v1/admin/reports', 'api/v1/admin/dashboard/reports'])
export class AdminDashboardReportsQueryController {
  constructor(private readonly service: AdminDashboardReportsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_DASHBOARD_REPORTS_RATE_TIER)
  @ApiOperation({ summary: 'Get Admin dashboard analytics reports (revenue, expenses, shift occupancy, branch summary, growth)' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'range', required: false, enum: ['thisMonth', 'last3Months', 'thisYear'] })
  getReports(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('range') range?: string,
  ): Promise<ApiSuccess<AdminDashboardReportsDomain>> {
    return this.service.getReports(gymId, branchId, range);
  }
}
