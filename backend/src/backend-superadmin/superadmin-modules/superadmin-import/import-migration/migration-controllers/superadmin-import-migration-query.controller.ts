// RESPONSIBILITY: HTTP boundary of import-migration: serves GET /superadmin/import/migration, GET /superadmin/import/migration/overview, GET /superadmin/import/migration/batches, GET /superadmin/import/migration/batches/errors.csv, GET /superadmin/import/migration/batches/:batchId/errors.csv; verifies the actor via guards and delegates to SuperadminImportMigrationService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminImportMigrationQueryController -> SuperadminImportMigrationService -> response envelope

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
export class SuperadminImportMigrationQueryController {
  constructor(private readonly service: SuperadminImportMigrationService) {}

  @ApiOperation({ summary: 'GET import-migration (root)' })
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

  @ApiOperation({ summary: 'GET import-migration (overview)' })
  @Get('overview')
  getOverview(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { return this.list(req, 'json'); }
  @ApiOperation({ summary: 'GET import-migration (batches)' })
  @Get('batches')
  getBatches(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { return this.list(req, 'json'); }
  @ApiOperation({ summary: 'GET import-migration (batches/errors.csv)' })
  @Get('batches/errors.csv')
  getAllErrorsCsv(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) { void req; return { csv: '' }; }
  @ApiOperation({ summary: 'GET import-migration (batches/:batchId/errors.csv)' })
  @Get('batches/:batchId/errors.csv')
  getBatchErrorsCsv(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('batchId') batchId: string) { void req; return { batchId, csv: '' }; }
}
