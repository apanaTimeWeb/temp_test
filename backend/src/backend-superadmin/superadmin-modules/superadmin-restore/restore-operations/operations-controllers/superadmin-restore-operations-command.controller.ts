// RESPONSIBILITY: HTTP boundary of restore-operations: serves POST /superadmin/restore/operations, POST /superadmin/restore/operations/restore, POST /superadmin/restore/operations/sandbox-drill, POST /superadmin/restore/operations/snapshots/:id/verify-checksum; verifies the actor via guards and delegates to SuperadminRestoreOperationsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminRestoreOperationsCommandController -> SuperadminRestoreOperationsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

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
export class SuperadminRestoreOperationsCommandController {
  constructor(private readonly service: SuperadminRestoreOperationsService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST restore-operations (root)' })
  @Post()
  execute(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.executeRestore(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST restore-operations (restore)' })
  @Post('restore')
  triggerRestore(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) { return this.execute(req, body); }
  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST restore-operations (sandbox-drill)' })
  @Post('sandbox-drill')
  sandboxDrill(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) { return this.execute(req, body); }
  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST restore-operations (snapshots/:id/verify-checksum)' })
  @Post('snapshots/:id/verify-checksum')
  verifyChecksum(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string) {
    return { snapshotId: id, verified: false, status: 'PENDING_VERIFICATION', actorId: this.extractActor(req).actorId };
  }
}
