// RESPONSIBILITY: HTTP boundary of backup-operations: serves GET /superadmin/backup/operations, GET /superadmin/backup/operations/schedules; verifies the actor via guards and delegates to SuperadminBackupOperationsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminBackupOperationsQueryController -> SuperadminBackupOperationsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminBackupOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/operations-services/superadmin-backup-operations.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - backup-operations')
@Controller(['superadmin/backup/operations', 'api/v1/superadmin/backup/operations', 'superadmin/data/backup-operations', 'api/v1/superadmin/data/backup-operations'])
export class SuperadminBackupOperationsQueryController {
  constructor(private readonly service: SuperadminBackupOperationsService) {}

  @ApiOperation({ summary: 'GET backup-operations (root)' })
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

  @ApiOperation({ summary: 'GET backup-operations (schedules)' })
  @Get('schedules')
  listSchedules(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.list(req, 'json');
  }
}
