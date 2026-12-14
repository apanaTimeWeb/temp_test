// RESPONSIBILITY: HTTP boundary of import-migration: serves POST /superadmin/import/migration, POST /superadmin/import/migration/validate, POST /superadmin/import/migration/commit, POST /superadmin/import/migration/batches/:batchId/rollback; verifies the actor via guards and delegates to SuperadminImportMigrationService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminImportMigrationCommandController -> SuperadminImportMigrationService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, HttpStatus, Param, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminImportMigrationService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-services/superadmin-import-migration.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - import-migration')
@Controller(['superadmin/import/migration', 'api/v1/superadmin/import/migration', 'superadmin/data/imports', 'api/v1/superadmin/data/imports'])
export class SuperadminImportMigrationCommandController {
  constructor(private readonly service: SuperadminImportMigrationService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST import-migration (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Import batch validated and persisted.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid import batch payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Post()
  submit(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.submit(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST import-migration (validate)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Import batch validated and persisted.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid import batch payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Post('validate')
  validateImport(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.validateImport(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST import-migration (commit)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Validated import batch committed.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid commit payload.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Import batch not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Import batch cannot be committed in current state.' })
  @Post('commit')
  commitImport(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.commitImport(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST import-migration (batches/:batchId/rollback)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Import batch rolled back.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid batchId parameter.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Import batch not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Import batch cannot be rolled back in current state.' })
  @Post('batches/:batchId/rollback')
  async rollbackBatch(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('batchId') batchId: string,
  ) {
    const res = await this.service.rollbackBatch(this.extractActor(req), batchId);
    return { ...res, success: true, batchId: res.id };
  }
}
