// RESPONSIBILITY: HTTP boundary of backup-operations: serves POST /superadmin/backup/operations, POST /superadmin/backup/operations/schedules, PATCH /superadmin/backup/operations/schedules/:id, PATCH /superadmin/backup/operations/schedules/:id/toggle, POST /superadmin/backup/operations/full-platform-backup; verifies the actor via guards and delegates to SuperadminBackupOperationsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminBackupOperationsCommandController -> SuperadminBackupOperationsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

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
export class SuperadminBackupOperationsCommandController {
  constructor(private readonly service: SuperadminBackupOperationsService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST backup-operations (root)' })
  @Post()
  trigger(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.trigger(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST backup-operations (schedules)' })
  @Post('schedules')
  createSchedule(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.trigger(req, body);
  }

  @ApiOperation({ summary: 'PATCH backup-operations (schedules/:id)' })
  @Patch('schedules/:id')
  updateSchedule(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string, @Body() body: unknown) {
    void id;
    return this.trigger(req, body);
  }

  @ApiOperation({ summary: 'PATCH backup-operations (schedules/:id/toggle)' })
  @Patch('schedules/:id/toggle')
  toggleSchedule(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string) {
    return this.service.toggleSchedule(this.extractActor(req), id);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST backup-operations (full-platform-backup)' })
  @Post('full-platform-backup')
  triggerFullBackup(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.trigger(req, { scope: 'PLATFORM_FULL' });
  }
}
