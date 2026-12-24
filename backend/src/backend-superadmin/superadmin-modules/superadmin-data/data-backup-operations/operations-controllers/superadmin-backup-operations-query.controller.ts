// RESPONSIBILITY: HTTP query boundary of backup-operations: serves GET / and GET /schedules with DTO validation, response envelope, and ?format=rag support.
// FLOW: HTTP request -> Guards -> SuperadminResponseInterceptor -> SuperadminValidationPipe -> Controller -> Service

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query, Req, Res, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_BACKUP_OPERATIONS_ROUTE_PREFIXES } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';
import { SuperadminBackupOperationsBackupSchedulesResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-command-response.dto.js';
import { SuperadminBackupOperationsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-filter.dto.js';
import { SuperadminBackupOperationsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-mappers/superadmin-backup-operations-rag.mapper.js';
import { SuperadminBackupOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-services/superadmin-backup-operations.service.js';

type SuperadminRequest = { user?: Record<string, unknown>; headers?: Record<string, string | undefined> };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - backup-operations')
@Controller([...SUPERADMIN_BACKUP_OPERATIONS_ROUTE_PREFIXES])
export class SuperadminBackupOperationsQueryController {
  constructor(private readonly service: SuperadminBackupOperationsService) {}

  @ApiOperation({ summary: 'GET backup-operations (root)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of backup operations (or markdown when ?format=rag).',
    type: SuperadminBackupOperationsBackupSchedulesResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query error.' })
  @Get()
  async list(
    @Req() req: SuperadminRequest,
    @Query() filter: SuperadminBackupOperationsFilterDto,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<SuperadminBackupOperationsBackupSchedulesResponseDto | string> {
    const result = await this.service.list(resolveVerifiedSuperadminActor(req), filter);
    if (filter?.format === 'rag') {
      res?.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return SuperadminBackupOperationsRagMapper.toRagDocument(result);
    }
    return result;
  }

  @ApiOperation({ summary: 'GET backup-operations (schedules)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of backup schedules.',
    type: SuperadminBackupOperationsBackupSchedulesResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query error.' })
  @Get('schedules')
  async listSchedules(
    @Req() req: SuperadminRequest,
    @Query() filter: SuperadminBackupOperationsFilterDto,
  ): Promise<SuperadminBackupOperationsBackupSchedulesResponseDto> {
    return this.service.listSchedules(resolveVerifiedSuperadminActor(req), filter);
  }

  @ApiOperation({ summary: 'GET backup-operations (libraries)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active libraries for TENANT_SNAPSHOT scope selection.' })
  @Get('libraries')
  async listLibraries(
    @Req() req: SuperadminRequest,
  ): Promise<{ items: Array<{ id: string; name: string; code: string }> }> {
    return this.service.listLibraries(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET backup-operations (:id/download)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Verified PostgreSQL custom-format backup dump stream.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid backup UUID.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Backup artifact not found or incomplete.' })
  @Get(':id/download')
  async downloadBackup(
    @Req() req: SuperadminRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.service.downloadBackup(resolveVerifiedSuperadminActor(req), id);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${file.fileName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    if (file.sha256Checksum) res.setHeader('X-Checksum-Sha256', file.sha256Checksum);
    res.status(HttpStatus.OK).send(file.buffer);
  }
}
