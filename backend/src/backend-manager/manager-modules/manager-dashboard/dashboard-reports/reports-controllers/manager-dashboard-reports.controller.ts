// RESPONSIBILITY: Query controller for manager dashboard reports (Rule 48).
// FLOW: HTTP request -> ManagerDashboardReportsQueryController -> ManagerDashboardReportsService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerDashboardReportsListToRag } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-mappers/manager-dashboard-reports-rag.mapper.js';
import { MANAGER_DASHBOARD_REPORTS_RATE_TIER } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-constants/manager-dashboard-reports.constants.js';
import { ManagerDashboardReportsQueryDto } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-dto/manager-dashboard-reports.dto.js';
import { ManagerDashboardReportsService } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-services/manager-dashboard-reports.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerDashboardReportsDomain } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-domain/manager-dashboard-reports.domain.js';

@ApiTags('Manager Dashboard - Reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller(['api/v1/manager/reports', 'api/v1/manager/dashboard/reports'])
export class ManagerDashboardReportsQueryController {
  constructor(private readonly service: ManagerDashboardReportsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_REPORTS_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard analytics reports (occupancy, growth, attendance, absentees, conversions, maintenance, shift profitability)' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getReports(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDashboardReportsQueryDto,
  ): Promise<ApiSuccess<ManagerDashboardReportsDomain>> {
    return this.service.getReports(libraryId, query.branchId, query.range);
  }
}
