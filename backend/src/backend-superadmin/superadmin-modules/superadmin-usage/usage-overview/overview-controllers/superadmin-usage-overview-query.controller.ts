// RESPONSIBILITY: HTTP boundary of usage-overview: serves GET /superadmin/usage/overview, GET /superadmin/usage/overview/summary, GET /superadmin/usage/overview/libraries/:libraryId, GET /superadmin/usage/overview/:libraryId; verifies the actor via guards and delegates to SuperadminUsageOverviewUsageListQueryService, SuperadminUsageOverviewLibraryUsageDetailQueryService, SuperadminUsageOverviewSystemUsageSummaryQueryService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminUsageOverviewQueryController -> SuperadminUsageOverviewUsageListQueryService | SuperadminUsageOverviewLibraryUsageDetailQueryService | SuperadminUsageOverviewSystemUsageSummaryQueryService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import {
  SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS,
  SUPERADMIN_USAGE_OVERVIEW_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-constants/superadmin-usage-overview-constants.js';
import { SuperadminUsageOverviewLibraryUsageDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-library-usage-detail-query.service.js';
import { SuperadminUsageOverviewSystemUsageSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-system-usage-summary-query.service.js';
import { SuperadminUsageOverviewUsageListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-usage-list-query.service.js';

import type { UsageOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - usage-overview')
@Controller(['superadmin/usage/overview', 'api/v1/superadmin/usage/overview', 'superadmin/usage', 'api/v1/superadmin/usage'])
export class SuperadminUsageOverviewQueryController {
  constructor(
    private readonly listQuery: SuperadminUsageOverviewUsageListQueryService,
    private readonly detailQuery: SuperadminUsageOverviewLibraryUsageDetailQueryService,
    private readonly summaryQuery: SuperadminUsageOverviewSystemUsageSummaryQueryService,
  ) {}

  @ApiOperation({ summary: 'GET usage-overview (root)' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: Record<string, unknown>,
  
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.listQuery.execute(this.extractActor(req), query)).then((res) => ({ format: 'rag', data: res }));
    }
    return this.listQuery.execute(this.extractActor(req), query);
  }

  @ApiOperation({ summary: 'GET usage-overview (summary)' })
  @Get('summary')
  summary(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.summaryQuery.execute(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET usage-overview (libraries/:libraryId)' })
  @Get('libraries/:libraryId')
  libraryDetail(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('libraryId') libraryId: string,
  ) {
    return this.detailQuery.execute(this.extractActor(req), libraryId);
  }

  @ApiOperation({ summary: 'GET usage-overview (:libraryId)' })
  @Get(':libraryId')
  detail(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('libraryId') libraryId: string,
  ) {
    return this.detailQuery.execute(this.extractActor(req), libraryId);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
