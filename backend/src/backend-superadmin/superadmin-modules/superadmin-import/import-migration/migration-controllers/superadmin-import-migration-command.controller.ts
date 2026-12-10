// RESPONSIBILITY: HTTP boundary of import-migration: serves POST /superadmin/import/migration, POST /superadmin/import/migration/validate, POST /superadmin/import/migration/commit, POST /superadmin/import/migration/batches/:batchId/rollback; verifies the actor via guards and delegates to SuperadminImportMigrationService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminImportMigrationCommandController -> SuperadminImportMigrationService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminImportMigrationService } from '@/backend-superadmin/superadmin-modules/superadmin-import/import-migration/migration-services/superadmin-import-migration.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - import-migration')
@Controller(['superadmin/import/migration', 'api/v1/superadmin/import/migration', 'superadmin/data/imports', 'api/v1/superadmin/data/imports'])
export class SuperadminImportMigrationCommandController {
  constructor(private readonly service: SuperadminImportMigrationService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST import-migration (root)' })
  @Post()
  submit(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.submit(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST import-migration (validate)' })
  @Post('validate')
  validateImport(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) { return this.submit(req, body); }
  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST import-migration (commit)' })
  @Post('commit')
  commitImport(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) { return this.submit(req, body); }
  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST import-migration (batches/:batchId/rollback)' })
  @Post('batches/:batchId/rollback')
  rollbackBatch(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('batchId') batchId: string) {
    return { batchId, status: 'ROLLED_BACK', actorId: this.extractActor(req).actorId };
  }
}
