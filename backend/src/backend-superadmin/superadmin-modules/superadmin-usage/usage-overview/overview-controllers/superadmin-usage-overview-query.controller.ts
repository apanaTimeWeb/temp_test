// RESPONSIBILITY: HTTP query boundary of usage-overview under strict 1:1 submodule route prefix.
// FLOW: HTTP request -> SuperadminUsageOverviewQueryController -> Query Services -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Param, Query, Req, UseFilters, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminUsageOverviewLibraryUsageDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-library-usage-detail-query.service.js';
import { SuperadminUsageOverviewSystemUsageSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-system-usage-summary-query.service.js';
import { SuperadminUsageOverviewUsageListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-usage-list-query.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - usage-overview')
@Controller(['superadmin/usage/overview', 'api/v1/superadmin/usage/overview'])
export class SuperadminUsageOverviewQueryController {
  constructor(
    private readonly listQuery: SuperadminUsageOverviewUsageListQueryService,
    private readonly detailQuery: SuperadminUsageOverviewLibraryUsageDetailQueryService,
    private readonly summaryQuery: SuperadminUsageOverviewSystemUsageSummaryQueryService,
  ) {}

  @ApiOperation({ summary: 'GET usage-overview (root)' })
  @ApiResponse({ status: 200, description: 'Usage overview list or RAG document retrieved.' })
  @ApiResponse({ status: 400, description: 'Invalid filter query.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Query() query: Record<string, unknown>,
    @Query('format') format?: string,
  ) {
    const effectiveQuery = format ? { ...query, format } : query;
    return this.listQuery.execute(this.extractActor(req), effectiveQuery);
  }

  @ApiOperation({ summary: 'GET usage-overview (summary)' })
  @ApiResponse({ status: 200, description: 'System usage summary retrieved.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get('summary')
  summary(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
  ) {
    return this.summaryQuery.execute(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET usage-overview (libraries/:libraryId)' })
  @ApiResponse({ status: 200, description: 'Library usage detail retrieved.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Library usage record not found.' })
  @Get('libraries/:libraryId')
  libraryDetail(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Param('libraryId') libraryId: string,
  ) {
    return this.detailQuery.execute(this.extractActor(req), libraryId);
  }

  private extractActor(
    req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
  ) {
    return resolveVerifiedSuperadminActor(req);
  }
}
