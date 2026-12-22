// RESPONSIBILITY: HTTP query boundary of usage-overview under strict 1:1 submodule route prefix.
// FLOW: HTTP request -> SuperadminUsageOverviewQueryController -> Query Services -> response envelope

import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Controller,
  Get,
  HttpStatus,
  Param,
  Query,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminUsageOverviewLibraryUsageDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-library-usage-detail-query.service.js';
import { SuperadminUsageOverviewSystemUsageSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-system-usage-summary-query.service.js';
import { SuperadminUsageOverviewUsageListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-usage-list-query.service.js';

type UsageReq = {
  user?: Record<string, unknown>;
  headers?: Record<string, string | undefined>;
  ip?: string;
};

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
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

  @ApiOperation({ summary: 'List library usage overview records or RAG document' })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'planTier', required: false, type: String })
  @ApiQuery({ name: 'severity', required: false, type: String })
  @ApiQuery({ name: 'overagePolicy', required: false, type: String })
  @ApiQuery({ name: 'hasPendingRequest', required: false, type: Boolean })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Usage overview list or RAG document retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query failed.' })
  @Get()
  list(@Req() req: UsageReq, @Query() query: Record<string, unknown>, @Query('format') format?: string) {
    return this.listQuery.execute(this.extractActor(req), format ? { ...query, format } : query);
  }

  @ApiOperation({ summary: 'Get system-wide usage summary aggregates' })
  @ApiResponse({ status: HttpStatus.OK, description: 'System usage summary retrieved.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query failed.' })
  @Get('summary')
  summary(@Req() req: UsageReq) {
    return this.summaryQuery.execute(this.extractActor(req));
  }

  @ApiOperation({ summary: 'Get single library 12-resource usage detail' })
  @ApiParam({ name: 'libraryId', type: String })
  @ApiResponse({ status: HttpStatus.OK, description: 'Library usage detail retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid library identifier.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Library usage record not found.' })
  @Get('libraries/:libraryId')
  libraryDetail(@Req() req: UsageReq, @Param('libraryId') libraryId: string) {
    return this.detailQuery.execute(this.extractActor(req), libraryId);
  }

  private extractActor(req: UsageReq) {
    return resolveVerifiedSuperadminActor(req);
  }
}
