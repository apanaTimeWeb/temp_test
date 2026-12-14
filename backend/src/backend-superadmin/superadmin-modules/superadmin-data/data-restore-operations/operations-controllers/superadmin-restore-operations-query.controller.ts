// RESPONSIBILITY: HTTP boundary of restore-operations: serves GET /superadmin/restore/operations, GET /superadmin/restore/operations/overview, GET /superadmin/restore/operations/snapshots, GET /superadmin/restore/operations/drills; verifies the actor via guards and delegates to SuperadminRestoreOperationsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminRestoreOperationsQueryController -> SuperadminRestoreOperationsService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminRestoreOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-services/superadmin-restore-operations.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - restore-operations')
@Controller([
  'superadmin/restore/operations',
  'api/v1/superadmin/restore/operations',
  'superadmin/data/restore-operations',
  'api/v1/superadmin/data/restore-operations',
])
export class SuperadminRestoreOperationsQueryController {
  constructor(private readonly service: SuperadminRestoreOperationsService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET restore-operations (root)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: 200, description: 'Restore operations listed.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
  ) {
    const res = await this.service.list(this.extractActor(req));
    if (format === 'rag') {
      return { format: 'rag', data: res };
    }
    return res;
  }

  @ApiOperation({ summary: 'GET restore-operations (overview)' })
  @ApiResponse({ status: 200, description: 'Restore operations overview retrieved.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get('overview')
  getOverview(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.getOverview(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET restore-operations (snapshots)' })
  @ApiQuery({ name: 'scope', required: false })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiResponse({ status: 200, description: 'Restore snapshots retrieved.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get('snapshots')
  getSnapshots(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('scope') scope?: string,
    @Query('tenantId') tenantId?: string,
    @Query('search') search?: string,
  ) {
    return this.service.listSnapshots(this.extractActor(req), { scope, tenantId, search });
  }

  @ApiOperation({ summary: 'GET restore-operations (drills)' })
  @ApiResponse({ status: 200, description: 'Sandbox restore drills retrieved.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get('drills')
  getDrills(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.listDrills(this.extractActor(req));
  }
}
