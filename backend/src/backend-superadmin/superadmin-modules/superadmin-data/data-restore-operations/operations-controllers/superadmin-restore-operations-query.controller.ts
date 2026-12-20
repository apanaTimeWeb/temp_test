// RESPONSIBILITY: HTTP read boundary of data-restore-operations: serves GET root, /overview, /snapshots, /drills with strict ?format= and local RAG mapper (no SQL).
// FLOW: HTTP request -> Guards -> SuperadminResponseInterceptor -> QueryController -> Service

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminRestoreOperationsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-exceptions/superadmin-restore-operations-exceptions.js';
import { SuperadminRestoreOperationsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-mappers/superadmin-restore-operations-rag.mapper.js';
import {
  RestoreFormatSchema,
  SuperadminRestoreOperationsService,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-services/superadmin-restore-operations.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor)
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
export class SuperadminRestoreOperationsQueryController {
  constructor(private readonly service: SuperadminRestoreOperationsService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  private parseFormat(format?: string): 'json' | 'rag' {
    if (format === undefined || format === '') return 'json';
    const parsed = RestoreFormatSchema.safeParse(format.toLowerCase());
    if (!parsed.success) {
      throw new SuperadminRestoreOperationsValidationException(
        'RESTORE.OPERATIONS.INVALID_FORMAT',
        `Unsupported format query value "${format}". Expected json or rag.`,
      );
    }
    return parsed.data;
  }

  @ApiOperation({ summary: 'GET restore-operations (root)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Restore operations listed.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Unsupported format query value.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
  ) {
    const resolvedFormat = this.parseFormat(format);
    const res = await this.service.list(this.extractActor(req));
    return resolvedFormat === 'rag' ? SuperadminRestoreOperationsRagMapper.toRagDocument(res.items) : res;
  }

  @ApiOperation({ summary: 'GET restore-operations (overview)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Restore operations overview retrieved.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get('overview')
  getOverview(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.getOverview(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET restore-operations (snapshots)' })
  @ApiQuery({ name: 'scope', required: false })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Restore snapshots retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get('snapshots')
  getSnapshots(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('scope') scope?: string,
    @Query('tenantId') tenantId?: string,
    @Query('search') search?: string,
  ) {
    return this.service.listSnapshots(this.extractActor(req), { scope, tenantId, search });
  }

  @ApiOperation({ summary: 'GET restore-operations (drills)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Sandbox restore drills retrieved.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get('drills')
  getDrills(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.listDrills(this.extractActor(req));
  }
}
