// RESPONSIBILITY: Thin query controller for manager dashboard overview with verified actor context and RAG envelope projection (Rule 48, 117).
// FLOW: HTTP GET -> ManagerDashboardOverviewQueryController -> ManagerDashboardOverviewService -> ApiResponse envelope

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
import { MANAGER_DASHBOARD_OVERVIEW_RATE_TIER } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants.js';
import { ManagerDashboardOverviewQueryDto } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-dto/manager-dashboard-overview.dto.js';
import { mapManagerDashboardOverviewListToRag } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview-rag.mapper.js';
import { ManagerDashboardOverviewService } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-services/manager-dashboard-overview.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerDashboardOverviewDomain } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain.js';
import type { ManagerDashboardOverviewActorContext } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractActor(req: AuthenticatedRequest): ManagerDashboardOverviewActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Dashboard - Overview')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:dashboard-overview')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller(['api/v1/manager/dashboard/overview', 'api/v1/manager/overview', 'api/v1/manager/dashboard'])
export class ManagerDashboardOverviewQueryController {
  constructor(private readonly service: ManagerDashboardOverviewService) {}

  private async handleSlice(
    slice: 'getOverview' | 'getKpis' | 'getRecentActivity' | 'getOccupancySummary' | 'getQuickStats',
    libraryId: string | undefined,
    query: ManagerDashboardOverviewQueryDto,
    req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain> | unknown> {
    const res = await this.service[slice](
      libraryId,
      query.branchId,
      { timeRange: query.timeRange, startDate: query.startDate, endDate: query.endDate },
      extractActor(req),
    );
    return query.format === 'rag' ? mapManagerDashboardOverviewListToRag(res) : res;
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard overview (KPIs, seat map, action items, recent admissions & enquiries)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Dashboard overview envelope' })
  getOverview(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain> | unknown> {
    return this.handleSlice('getOverview', libraryId, query, req);
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard KPI cards' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Dashboard KPIs envelope' })
  getKpis(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain> | unknown> {
    return this.handleSlice('getKpis', libraryId, query, req);
  }

  @Get('recent-activity')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard recent admissions and enquiries' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Dashboard recent activity envelope' })
  getRecentActivity(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain> | unknown> {
    return this.handleSlice('getRecentActivity', libraryId, query, req);
  }

  @Get('occupancy-summary')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard seat occupancy summary' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Dashboard occupancy summary envelope' })
  getOccupancySummary(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain> | unknown> {
    return this.handleSlice('getOccupancySummary', libraryId, query, req);
  }

  @Get('quick-stats')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DASHBOARD_OVERVIEW_RATE_TIER)
  @ApiOperation({ summary: 'Get Manager dashboard quick action stats' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Dashboard quick stats envelope' })
  getQuickStats(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDashboardOverviewQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerDashboardOverviewDomain> | unknown> {
    return this.handleSlice('getQuickStats', libraryId, query, req);
  }
}
