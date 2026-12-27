// RESPONSIBILITY: Thin query controller for manager dashboard reports with verified actor context and RAG envelope projection (Rule 48, 117).
// FLOW: HTTP GET -> ManagerDashboardReportsQueryController -> ManagerDashboardReportsService -> ApiResponse envelope

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { MANAGER_DASHBOARD_REPORTS_RATE_TIER } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-constants/manager-dashboard-reports.constants.js';
import { ManagerDashboardReportsQueryDto } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-dto/manager-dashboard-reports.dto.js';
import { mapManagerDashboardReportsListToRag } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-mappers/manager-dashboard-reports-rag.mapper.js';
import { ManagerDashboardReportsService } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-services/manager-dashboard-reports.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerDashboardReportsDomain } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-domain/manager-dashboard-reports.domain.js';
import type { ManagerDashboardReportsActorContext } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-types/manager-dashboard-reports.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractActor(req: AuthenticatedRequest): ManagerDashboardReportsActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Dashboard - Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:dashboard-reports')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller(['api/v1/manager/reports', 'api/v1/manager/dashboard/reports'])
export class ManagerDashboardReportsQueryController {
  constructor(private readonly service: ManagerDashboardReportsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_REPORTS_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard analytics reports' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Dashboard analytics reports envelope' })
  async getReports(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDashboardReportsQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerDashboardReportsDomain> | unknown> {
    const res = await this.service.getReports(
      libraryId,
      query.branchId,
      query.range,
      { startDate: query.startDate, endDate: query.endDate },
      extractActor(req),
    );
    return query.format === 'rag' ? mapManagerDashboardReportsListToRag(res) : res;
  }
}
