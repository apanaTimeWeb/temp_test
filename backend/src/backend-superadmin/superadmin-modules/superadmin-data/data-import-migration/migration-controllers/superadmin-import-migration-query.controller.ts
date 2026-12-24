// RESPONSIBILITY: HTTP read boundary of import-migration: serves GET root, /overview, /batches, /libraries, /batches/errors.csv, /batches/:batchId/errors.csv; delegates to SuperadminImportMigrationService (no SQL).
// FLOW: HTTP request -> SuperadminImportMigrationQueryController -> SuperadminImportMigrationService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Param, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminImportMigrationValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-exceptions/superadmin-import-migration-exceptions.js';
import { SuperadminImportMigrationRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-mappers/superadmin-import-migration-rag.mapper.js';
import {
  ImportFormatSchema,
  SuperadminImportMigrationService,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-services/superadmin-import-migration.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - import-migration')
@Controller(['superadmin/import/migration', 'api/v1/superadmin/import/migration', 'superadmin/data/imports', 'api/v1/superadmin/data/imports'])
export class SuperadminImportMigrationQueryController {
  constructor(private readonly service: SuperadminImportMigrationService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  private parseFormat(format?: string): 'json' | 'rag' {
    if (format === undefined || format === '') return 'json';
    const parsed = ImportFormatSchema.safeParse(format.toLowerCase());
    if (!parsed.success) {
      throw new SuperadminImportMigrationValidationException(
        'IMPORT.MIGRATION.INVALID_FORMAT',
        `Unsupported format query value "${format}". Expected json or rag.`,
      );
    }
    return parsed.data;
  }

  @ApiOperation({ summary: 'GET import-migration (root)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiQuery({ name: 'libraryId', required: false })
  @ApiQuery({ name: 'entityType', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Import batches retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or format query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
    @Query('libraryId') libraryId?: string,
    @Query('entityType') entityType?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const resolvedFormat = this.parseFormat(format);
    const filter = {
      ...(libraryId ? { libraryId } : {}),
      ...(entityType ? { entityType } : {}),
      ...(status ? { status } : {}),
      ...(page ? { page } : {}),
      ...(limit ? { limit } : {}),
    };
    const res = await this.service.list(this.extractActor(req), filter);
    return resolvedFormat === 'rag' ? SuperadminImportMigrationRagMapper.toRagDocument(res.items) : res;
  }

  @ApiOperation({ summary: 'GET import-migration (overview)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Import overview metrics retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get('overview')
  getOverview(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.getOverview(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET import-migration (batches)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiQuery({ name: 'libraryId', required: false })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'entityType', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Import batches retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or format query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get('batches')
  async getBatches(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
    @Query('libraryId') libraryId?: string,
    @Query('tenantId') tenantId?: string,
    @Query('entityType') entityType?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const resolvedFormat = this.parseFormat(format);
    const resolvedLib = libraryId ?? tenantId;
    const filter = {
      ...(resolvedLib && resolvedLib !== 'ALL' ? { libraryId: resolvedLib } : {}),
      ...(entityType && entityType !== 'ALL' ? { entityType } : {}),
      ...(status && status !== 'ALL' ? { status } : {}),
      ...(page ? { page } : {}),
      ...(limit ? { limit } : {}),
    };
    const res = await this.service.listBatches(this.extractActor(req), filter);
    return resolvedFormat === 'rag' ? SuperadminImportMigrationRagMapper.toRagDocument(res.items) : res;
  }

  @ApiOperation({ summary: 'GET import-migration (libraries)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Registered library tenants for data import ingestion.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get('libraries')
  getLibraries(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.listLibraries(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET import-migration (branches)' })
  @ApiQuery({ name: 'libraryId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active branches available for scoped data import.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid libraryId parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get('branches')
  getBranches(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('libraryId') libraryId?: string,
  ) {
    return this.service.listBranches(this.extractActor(req), libraryId);
  }

  @ApiOperation({ summary: 'GET import-migration (batches/errors.csv)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Import validation errors exported as CSV.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get('batches/errors.csv')
  getAllErrorsCsv(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.getAllErrorsCsv(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET import-migration (batches/:batchId/errors.csv)' })
  @ApiParam({ name: 'batchId', description: 'UUID of the import batch.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Batch validation errors exported as CSV.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid batchId parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Import batch not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get('batches/:batchId/errors.csv')
  getBatchErrorsCsv(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('batchId') batchId: string,
  ) {
    return this.service.getBatchErrorsCsv(this.extractActor(req), batchId);
  }
}
