// RESPONSIBILITY: HTTP boundary of restore-operations: serves GET /superadmin/restore/operations, GET /superadmin/restore/operations/overview, GET /superadmin/restore/operations/snapshots, GET /superadmin/restore/operations/drills; verifies the actor via guards and delegates to SuperadminRestoreOperationsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminRestoreOperationsQueryController -> SuperadminRestoreOperationsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminRestoreOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-restore/restore-operations/operations-services/superadmin-restore-operations.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - restore-operations')
@Controller(['superadmin/restore/operations', 'api/v1/superadmin/restore/operations', 'superadmin/data/restore-operations', 'api/v1/superadmin/data/restore-operations'])
export class SuperadminRestoreOperationsQueryController {
  constructor(private readonly service: SuperadminRestoreOperationsService) {}

  @ApiOperation({ summary: 'GET restore-operations (root)' })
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

  @ApiOperation({ summary: 'GET restore-operations (overview)' })
  @Get('overview')
  getOverview(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { return this.list(req, 'json'); }
  @ApiOperation({ summary: 'GET restore-operations (snapshots)' })
  @Get('snapshots')
  getSnapshots(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { return this.list(req, 'json'); }
  @ApiOperation({ summary: 'GET restore-operations (drills)' })
  @Get('drills')
  getDrills(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { return this.list(req, 'json'); }
}
