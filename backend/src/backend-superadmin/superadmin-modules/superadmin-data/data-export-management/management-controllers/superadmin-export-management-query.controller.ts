// RESPONSIBILITY: HTTP boundary of export-management: serves GET /superadmin/export/management, GET /superadmin/export/management/overview, GET /superadmin/export/management/jobs, GET /superadmin/export/management/tenants, GET /superadmin/export/management/branches, GET /superadmin/export/management/jobs/:id/download; verifies the actor via guards and delegates to SuperadminExportManagementService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminExportManagementQueryController -> SuperadminExportManagementService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Param, Query, Req, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminExportManagementRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-mappers/superadmin-export-management-rag.mapper.js';
import { SuperadminExportManagementService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-services/superadmin-export-management.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - export-management')
@Controller(['superadmin/export/management', 'api/v1/superadmin/export/management', 'superadmin/data/exports', 'api/v1/superadmin/data/exports'])
export class SuperadminExportManagementQueryController {
  constructor(private readonly service: SuperadminExportManagementService) {}

  @ApiOperation({ summary: 'GET export-management (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Export jobs retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
    @Query('dataset') dataset?: string,
    @Query('status') status?: string,
    @Query('libraryId') libraryId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const filter = {
      ...(dataset ? { dataset } : {}),
      ...(status ? { status } : {}),
      ...(libraryId ? { libraryId } : {}),
      ...(page ? { page } : {}),
      ...(limit ? { limit } : {}),
    };
    const res = await this.service.list(this.extractActor(req), filter);
    if (format === 'rag') {
      return SuperadminExportManagementRagMapper.toRagDocument(res.items);
    }
    return res;
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET export-management (overview)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Export overview metrics retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get('overview')
  getOverview(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.getOverview(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET export-management (jobs)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Export jobs retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get('jobs')
  getJobs(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('scope') scope?: string,
    @Query('dataset') dataset?: string,
    @Query('status') status?: string,
    @Query('libraryId') libraryId?: string,
    @Query('tenantId') tenantId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const resolvedLib = libraryId ?? tenantId;
    const filter = {
      ...(scope && scope !== 'ALL' ? { scope } : {}),
      ...(dataset && dataset !== 'ALL' ? { dataset } : {}),
      ...(status && status !== 'ALL' ? { status } : {}),
      ...(resolvedLib && resolvedLib !== 'ALL' ? { libraryId: resolvedLib } : {}),
      ...(page ? { page } : {}),
      ...(limit ? { limit } : {}),
    };
    return this.service.listJobs(this.extractActor(req), filter);
  }

  @ApiOperation({ summary: 'GET export-management (tenants)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tenant libraries retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get('tenants')
  getTenants(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.listTenants(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET export-management (branches)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tenant branches retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid libraryId query.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get('branches')
  getBranches(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('libraryId') libraryId?: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.service.listBranches(this.extractActor(req), libraryId ?? tenantId);
  }

  @ApiOperation({ summary: 'GET export-management (jobs/:id/download)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Verified export artifact metadata returned.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid export job id.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Export job not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Export artifact is not READY for download.' })
  @Get('jobs/:id/download')
  downloadJob(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
  ) {
    return this.service.downloadJob(this.extractActor(req), id);
  }
}
