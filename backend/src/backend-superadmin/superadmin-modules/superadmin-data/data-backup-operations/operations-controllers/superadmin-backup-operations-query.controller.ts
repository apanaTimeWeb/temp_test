// RESPONSIBILITY: HTTP query boundary of backup-operations: serves GET /superadmin/backup/operations and GET /schedules with DTO validation and ?format=rag support.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminValidationPipe -> SuperadminBackupOperationsQueryController

import { Controller, Get, HttpStatus, Query, Req, Res, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_BACKUP_OPERATIONS_ROUTE_PREFIXES } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';
import { SuperadminBackupOperationsBackupSchedulesResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-command-response.dto.js';
import { SuperadminBackupOperationsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-filter.dto.js';
import { SuperadminBackupOperationsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-mappers/superadmin-backup-operations-rag.mapper.js';
import { SuperadminBackupOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-services/superadmin-backup-operations.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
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
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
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
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get('schedules')
  async listSchedules(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() filter: SuperadminBackupOperationsFilterDto,
  ): Promise<SuperadminBackupOperationsBackupSchedulesResponseDto> {
    return this.service.listSchedules(resolveVerifiedSuperadminActor(req), filter);
  }
}
