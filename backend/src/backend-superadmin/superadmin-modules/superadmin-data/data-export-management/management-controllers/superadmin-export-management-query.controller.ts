// RESPONSIBILITY: HTTP query boundary of data-export-management with RBAC, response envelope, format validation, and OpenAPI metadata.
// FLOW: HTTP request -> Guards -> SuperadminResponseInterceptor -> Pipe -> Controller -> Service -> RAG mapper/envelope

import { Controller, Get, HttpStatus, Param, Query, Req, Res, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminExportManagementRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-mappers/superadmin-export-management-rag.mapper.js';
import { SuperadminExportManagementService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-services/superadmin-export-management.service.js';

type SuperadminRequest = { user?: Record<string, unknown>; headers?: Record<string, string | undefined> };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - export-management')
@Controller(['superadmin/export/management', 'api/v1/superadmin/export/management', 'superadmin/data/exports', 'api/v1/superadmin/data/exports'])
export class SuperadminExportManagementQueryController {
  constructor(private readonly service: SuperadminExportManagementService) {}

  @ApiOperation({ summary: 'GET export-management (root)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Export jobs retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query error.' })
  @Get()
  async list(
    @Req() req: SuperadminRequest,
    @Query('format') format?: string,
    @Query('dataset') dataset?: string,
    @Query('status') status?: string,
    @Query('libraryId') libraryId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const validatedFormat = this.service.validateResponseFormat(format);
    const filter = {
      ...(dataset ? { dataset } : {}),
      ...(status ? { status } : {}),
      ...(libraryId ? { libraryId } : {}),
      ...(page ? { page } : {}),
      ...(limit ? { limit } : {}),
    };
    const res = await this.service.list(resolveVerifiedSuperadminActor(req), filter);
    return validatedFormat === 'rag' ? SuperadminExportManagementRagMapper.toRagDocument(res.items) : res;
  }

  @ApiOperation({ summary: 'GET export-management (overview)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Export overview metrics retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query error.' })
  @Get('overview')
  getOverview(@Req() req: SuperadminRequest) {
    return this.service.getOverview(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET export-management (jobs)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Export jobs retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query error.' })
  @Get('jobs')
  getJobs(
    @Req() req: SuperadminRequest,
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
    return this.service.listJobs(resolveVerifiedSuperadminActor(req), filter);
  }

  @ApiOperation({ summary: 'GET export-management (tenants)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tenant libraries retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query error.' })
  @Get('tenants')
  getTenants(@Req() req: SuperadminRequest) {
    return this.service.listTenants(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET export-management (branches)' })
  @ApiQuery({ name: 'libraryId', required: false, description: 'Optional library UUID filter.' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Alias for libraryId.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tenant branches retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid libraryId query.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query error.' })
  @Get('branches')
  getBranches(@Req() req: SuperadminRequest, @Query('libraryId') libraryId?: string, @Query('tenantId') tenantId?: string) {
    return this.service.listBranches(resolveVerifiedSuperadminActor(req), libraryId ?? tenantId);
  }

  @ApiOperation({ summary: 'GET export-management (jobs/:id/download)' })
  @ApiParam({ name: 'id', description: 'Export job UUID.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Verified export artifact metadata returned.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid export job id.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Export job not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Export artifact is not READY for download.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query error.' })
  @Get('jobs/:id/download')
  async downloadJob(@Req() req: SuperadminRequest, @Param('id') id: string, @Res() res: Response): Promise<void> {
    const file = await this.service.downloadJob(resolveVerifiedSuperadminActor(req), id);
    const safeHeaderName = file.fileName.replace(/["\r\n]/g, '_');
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${safeHeaderName}"`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, X-Checksum-Sha256');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    if (file.sha256Checksum) res.setHeader('X-Checksum-Sha256', file.sha256Checksum);
    res.status(HttpStatus.OK).send(file.buffer);
  }
}
