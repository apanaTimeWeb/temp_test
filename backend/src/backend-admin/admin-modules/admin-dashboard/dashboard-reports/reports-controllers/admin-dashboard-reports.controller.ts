// RESPONSIBILITY: Query controller for dashboard reports (Rule 48).
// FLOW: HTTP request -> AdminDashboardReportsQueryController -> AdminDashboardReportsService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminDashboardReportsListToRag } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-mappers/admin-dashboard-reports-rag.mapper.js';
import { ADMIN_DASHBOARD_REPORTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-constants/admin-dashboard-reports.constants.js';
import { AdminDashboardReportsQueryDto } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-dto/admin-dashboard-reports.dto.js';
import { AdminDashboardReportsService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-services/admin-dashboard-reports.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminDashboardReportsDomain } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-domain/admin-dashboard-reports.domain.js';

@ApiTags('Admin Dashboard - Reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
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
  @ApiQuery({ name: 'format', required: false })
  async getReports(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminDashboardReportsQueryDto = new AdminDashboardReportsQueryDto(),
  ): Promise<ApiSuccess<AdminDashboardReportsDomain> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    const res = await this.service.getReports(libraryId, authorizedBranchId, query.range);
    if (query.format === 'rag') {
      return mapAdminDashboardReportsListToRag([res.data]);
    }
    return res;
  }
}
