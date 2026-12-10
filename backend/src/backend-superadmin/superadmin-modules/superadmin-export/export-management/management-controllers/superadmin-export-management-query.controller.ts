// RESPONSIBILITY: HTTP boundary of export-management: serves GET /superadmin/export/management, GET /superadmin/export/management/overview, GET /superadmin/export/management/jobs, GET /superadmin/export/management/tenants, GET /superadmin/export/management/branches, GET /superadmin/export/management/jobs/:id/download; verifies the actor via guards and delegates to SuperadminExportManagementService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminExportManagementQueryController -> SuperadminExportManagementService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminExportManagementService } from '@/backend-superadmin/superadmin-modules/superadmin-export/export-management/management-services/superadmin-export-management.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - export-management')
@Controller(['superadmin/export/management', 'api/v1/superadmin/export/management', 'superadmin/data/exports', 'api/v1/superadmin/data/exports'])
export class SuperadminExportManagementQueryController {
  constructor(private readonly service: SuperadminExportManagementService) {}

  @ApiOperation({ summary: 'GET export-management (root)' })
  @Get()
  list(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.service.list(this.extractActor(req))).then((res) => ({ format: 'rag', data: res }));
    }
    return this.service.list(this.extractActor(req));
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET export-management (overview)' })
  @Get('overview')
  getOverview(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { return this.list(req, 'json'); }
  @ApiOperation({ summary: 'GET export-management (jobs)' })
  @Get('jobs')
  getJobs(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { return this.list(req, 'json'); }
  @ApiOperation({ summary: 'GET export-management (tenants)' })
  @Get('tenants')
  getTenants(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { return this.list(req, 'json'); }
  @ApiOperation({ summary: 'GET export-management (branches)' })
  @Get('branches')
  getBranches(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { return this.list(req, 'json'); }
  @ApiOperation({ summary: 'GET export-management (jobs/:id/download)' })
  @Get('jobs/:id/download')
  downloadJob(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string) {
    return { jobId: id, status: 'QUEUED', actorId: this.extractActor(req).actorId };
  }
}
