// RESPONSIBILITY: HTTP boundary of restore-operations: serves POST /superadmin/restore/operations, POST /superadmin/restore/operations/restore, POST /superadmin/restore/operations/sandbox-drill, POST /superadmin/restore/operations/snapshots/:id/verify-checksum; verifies the actor via guards and delegates to SuperadminRestoreOperationsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminRestoreOperationsCommandController -> SuperadminRestoreOperationsService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Param, ParseUUIDPipe, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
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
export class SuperadminRestoreOperationsCommandController {
  constructor(private readonly service: SuperadminRestoreOperationsService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST restore-operations (root)' })
  @ApiResponse({ status: 201, description: 'Restore operation queued for verification.' })
  @ApiResponse({ status: 400, description: 'Invalid restore request payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Post()
  execute(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.executeRestore(this.extractActor(req), body, 'RESTORE');
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST restore-operations (restore)' })
  @ApiResponse({ status: 201, description: 'Restore operation queued for verification.' })
  @ApiResponse({ status: 400, description: 'Invalid restore request payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Post('restore')
  triggerRestore(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.executeRestore(this.extractActor(req), body, 'RESTORE');
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST restore-operations (sandbox-drill)' })
  @ApiResponse({ status: 201, description: 'Sandbox drill queued for verification.' })
  @ApiResponse({ status: 400, description: 'Invalid sandbox drill payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Post('sandbox-drill')
  sandboxDrill(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.executeSandboxDrill(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST restore-operations (snapshots/:id/verify-checksum)' })
  @ApiResponse({ status: 200, description: 'Snapshot checksum verification recorded.' })
  @ApiResponse({ status: 400, description: 'Invalid snapshot ID.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Snapshot not found.' })
  @Post('snapshots/:id/verify-checksum')
  verifyChecksum(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.verifySnapshotChecksum(this.extractActor(req), id);
  }
}
