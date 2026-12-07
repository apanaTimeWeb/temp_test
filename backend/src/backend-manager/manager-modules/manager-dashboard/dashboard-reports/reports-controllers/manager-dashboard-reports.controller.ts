// RESPONSIBILITY: Query controller for manager dashboard reports (Rule 48).
import { Controller, Get, Headers, HttpCode, HttpStatus, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { MANAGER_DASHBOARD_REPORTS_RATE_TIER } from '../reports-constants/manager-dashboard-reports.constants.ts';
import type { ManagerDashboardReportsDomain } from '../reports-domain/manager-dashboard-reports.domain.ts';
import { ManagerDashboardReportsQueryDto } from '../reports-dto/manager-dashboard-reports.dto.ts';
import { ManagerDashboardReportsService } from '../reports-services/manager-dashboard-reports.service.ts';

@ApiTags('Manager Dashboard - Reports')
@Controller(['api/v1/manager/reports', 'api/v1/manager/dashboard/reports'])
export class ManagerDashboardReportsQueryController {
  constructor(private readonly service: ManagerDashboardReportsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_REPORTS_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard analytics reports (occupancy, growth, attendance, absentees, conversions, maintenance, shift profitability)' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  getReports(
    @Headers('x-gym-id') gymId: string | undefined,
    @Query() query: ManagerDashboardReportsQueryDto,
  ): Promise<ApiSuccess<ManagerDashboardReportsDomain>> {
    return this.service.getReports(gymId, query.branchId, query.range);
  }
}
