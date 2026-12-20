// RESPONSIBILITY: Nest CQRS query routes for branches-overview (Rule 48 & Rule 117).
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminValidationPipe -> SuperadminBranchesOverviewQueryController

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminBranchesOverviewBranchDirectoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-directory-query.service.js';
import { SuperadminBranchesOverviewLibraryLookupQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-library-lookup-query.service.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - branches-overview')
@Controller('api/v1/superadmin/branches')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminBranchesOverviewQueryController {
  constructor(
    private readonly queryService: SuperadminBranchesOverviewBranchDirectoryQueryService,
    private readonly libraryLookupService: SuperadminBranchesOverviewLibraryLookupQueryService,
  ) {}

  @ApiOperation({ summary: 'GET branches-overview (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated branch directory or RAG projection.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get()
  async list(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Query() query: Record<string, unknown>,
  ): Promise<unknown> {
    const ctx = req.user as StandalonePlatformActorContext;
    if (query?.format === 'rag') {
      return {
        success: true,
        message: 'OK',
        data: await this.queryService.listRag(ctx, query),
        requestId: ctx.requestId,
        statusCode: HttpStatus.OK,
      };
    }
    return this.queryService.listJson(ctx, query);
  }

  @ApiOperation({ summary: 'GET branches-overview (libraries)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Libraries quota lookup for branch creation and filtering.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get('libraries')
  async listLibraries(@Req() req: { user?: StandalonePlatformActorContext }): Promise<unknown> {
    const ctx = req.user as StandalonePlatformActorContext;
    return this.libraryLookupService.listLibraries(ctx);
  }

  @ApiOperation({ summary: 'GET branches-overview (:id/audit-logs)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Persisted PostgreSQL audit log trail for a branch.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid branch UUID.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get(':id/audit-logs')
  async listAuditLogs(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<unknown> {
    return this.queryService.listAuditLogs(req.user as StandalonePlatformActorContext, id);
  }
}
