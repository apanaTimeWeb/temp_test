// RESPONSIBILITY: Thin query controller for dashboard analytics reports with RAG projection.
// FLOW: HTTP request -> AdminDashboardReportsQueryController -> service -> ApiSuccess / RAG

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import {
  AdminTenantId,
  AdminTenantScope,
  resolveAuthorizedBranchId,
  type AdminTenantContext,
} from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { CorePlanCapabilityGuard } from '@/core/feature-governance/core-plan-capability.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { RequirePlanCapability } from '@/core/feature-governance/core-require-plan-capability.decorator.js';

import {
  ADMIN_DASHBOARD_REPORT_RANGES,
  ADMIN_DASHBOARD_REPORTS_FORMAT_VALUES,
  ADMIN_DASHBOARD_REPORTS_RATE_TIER,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-constants/admin-dashboard-reports.constants.js';
import { AdminDashboardReportsQueryDto } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-dto/admin-dashboard-reports.dto.js';
import { mapAdminDashboardReportsListToRag } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-mappers/admin-dashboard-reports-rag.mapper.js';
import { AdminDashboardReportsService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-services/admin-dashboard-reports.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminDashboardReportsDomain } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-domain/admin-dashboard-reports.domain.js';

@ApiTags('Admin Dashboard - Reports')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard, CorePlanCapabilityGuard)
@RequireFeature('admin:dashboard-reports')
@RequirePlanCapability('advancedReports')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/reports')
export class AdminDashboardReportsQueryController {
  constructor(private readonly service: AdminDashboardReportsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_DASHBOARD_REPORTS_RATE_TIER)
  @ApiOperation({ summary: 'Get Admin dashboard analytics reports (revenue, expenses, shift occupancy, branch summary, growth)' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'range', required: false, enum: ADMIN_DASHBOARD_REPORT_RANGES })
  @ApiQuery({ name: 'format', required: false, enum: ADMIN_DASHBOARD_REPORTS_FORMAT_VALUES })
  @ApiResponse({ status: HttpStatus.OK, description: 'Dashboard analytics report returned' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async getReports(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminDashboardReportsQueryDto = new AdminDashboardReportsQueryDto(),
  ): Promise<ApiSuccess<AdminDashboardReportsDomain> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    const res = await this.service.getReports(libraryId, authorizedBranchId, query.range);
    if (query.format === 'rag') {
      return mapAdminDashboardReportsListToRag(res);
    }
    return res;
  }
}
