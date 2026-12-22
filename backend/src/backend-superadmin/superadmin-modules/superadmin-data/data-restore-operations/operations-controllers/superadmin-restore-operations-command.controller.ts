// RESPONSIBILITY: HTTP write boundary of data-restore-operations: serves POST root, /restore, /sandbox-drill, /snapshots/:id/verify-checksum (no SQL).
// FLOW: HTTP request -> Guards -> SuperadminResponseInterceptor -> SuperadminIdempotencyInterceptor -> CommandController -> Service

import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, HttpStatus, Param, ParseUUIDPipe, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminRestoreOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-services/superadmin-restore-operations.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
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

  @ApiOperation({ summary: 'POST restore-operations (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Restore operation queued for verification.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid restore request payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Target library not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate restore job conflict.' })
  @Post()
  execute(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.executeRestore(this.extractActor(req), body, 'RESTORE');
  }

  @ApiOperation({ summary: 'POST restore-operations (restore)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Restore operation queued for verification.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid restore request payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Target library not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate restore job conflict.' })
  @Post('restore')
  triggerRestore(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.executeRestore(this.extractActor(req), body, 'RESTORE');
  }

  @ApiOperation({ summary: 'POST restore-operations (sandbox-drill)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Sandbox drill queued for verification.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid sandbox drill payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Target library not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate drill conflict.' })
  @Post('sandbox-drill')
  sandboxDrill(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.executeSandboxDrill(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'POST restore-operations (snapshots/:id/verify-checksum)' })
  @ApiParam({ name: 'id', description: 'UUID of the snapshot to mark checksum verified.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Snapshot checksum verification recorded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid snapshot ID.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Snapshot not found.' })
  @Post('snapshots/:id/verify-checksum')
  verifyChecksum(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.verifySnapshotChecksum(this.extractActor(req), id);
  }
}
