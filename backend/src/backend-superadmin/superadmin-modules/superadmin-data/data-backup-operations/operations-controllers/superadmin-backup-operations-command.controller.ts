// RESPONSIBILITY: HTTP command boundary of backup-operations with DTO validation, response envelope, idempotency, and schedule lifecycle delegation.
// FLOW: HTTP request -> Guards -> SuperadminResponseInterceptor -> SuperadminIdempotencyInterceptor -> Pipe -> Controller -> Service

import { Body, Controller, Delete, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_BACKUP_OPERATIONS_ROUTE_PREFIXES } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';
import { SuperadminBackupOperationsCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-command-response.dto.js';
import { SuperadminBackupOperationsFullPlatformBackupRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-full-platform-backup-request.dto.js';
import { SuperadminBackupOperationsScheduleCreateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-schedule-create-request.dto.js';
import { SuperadminBackupOperationsScheduleToggleRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-schedule-toggle-request.dto.js';
import { SuperadminBackupOperationsScheduleUpdateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-schedule-update-request.dto.js';
import { SuperadminBackupOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-services/superadmin-backup-operations.service.js';

type SuperadminRequest = { user?: Record<string, unknown>; headers?: Record<string, string | undefined> };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - backup-operations')
@Controller([...SUPERADMIN_BACKUP_OPERATIONS_ROUTE_PREFIXES])
export class SuperadminBackupOperationsCommandController {
  constructor(private readonly service: SuperadminBackupOperationsService) {}

  @ApiOperation({ summary: 'POST backup-operations (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: SuperadminBackupOperationsCommandResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid backup trigger payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate backup operation conflict.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database persistence error.' })
  @Post()
  async trigger(
    @Req() req: SuperadminRequest,
    @Body() body: SuperadminBackupOperationsFullPlatformBackupRequestDto,
  ): Promise<SuperadminBackupOperationsCommandResponseDto> {
    return this.service.trigger(resolveVerifiedSuperadminActor(req), body);
  }

  @ApiOperation({ summary: 'POST backup-operations (schedules)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: SuperadminBackupOperationsCommandResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid backup schedule payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate backup schedule conflict.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database persistence error.' })
  @Post('schedules')
  async createSchedule(
    @Req() req: SuperadminRequest,
    @Body() body: SuperadminBackupOperationsScheduleCreateRequestDto,
  ): Promise<SuperadminBackupOperationsCommandResponseDto> {
    return this.service.createSchedule(resolveVerifiedSuperadminActor(req), body);
  }

  @ApiOperation({ summary: 'PATCH backup-operations (schedules/:id)' })
  @ApiParam({ name: 'id', description: 'Backup schedule UUID.' })
  @ApiResponse({ status: HttpStatus.OK, type: SuperadminBackupOperationsCommandResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid schedule ID or payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Backup schedule not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database persistence error.' })
  @Patch('schedules/:id')
  async updateSchedule(
    @Req() req: SuperadminRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: SuperadminBackupOperationsScheduleUpdateRequestDto,
  ): Promise<SuperadminBackupOperationsCommandResponseDto> {
    return this.service.updateSchedule(resolveVerifiedSuperadminActor(req), id, body);
  }

  @ApiOperation({ summary: 'PATCH backup-operations (schedules/:id/toggle)' })
  @ApiParam({ name: 'id', description: 'Backup schedule UUID.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Schedule toggled.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid schedule ID or toggle body.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Backup schedule not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database persistence error.' })
  @Patch('schedules/:id/toggle')
  async toggleSchedule(
    @Req() req: SuperadminRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body?: SuperadminBackupOperationsScheduleToggleRequestDto,
  ): Promise<{ id: string; isActive: boolean; scheduleId: string; enabled: boolean; status: string; toggledAt: string; actorId: string }> {
    const res = await this.service.toggleSchedule(resolveVerifiedSuperadminActor(req), id, body);
    return { ...res, id: res.scheduleId, isActive: res.enabled };
  }

  @ApiOperation({ summary: 'POST backup-operations (full-platform-backup)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: SuperadminBackupOperationsCommandResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid backup request payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database persistence error.' })
  @Post('full-platform-backup')
  async triggerFullBackup(
    @Req() req: SuperadminRequest,
    @Body() body?: SuperadminBackupOperationsFullPlatformBackupRequestDto,
  ): Promise<SuperadminBackupOperationsCommandResponseDto & { snapshotId: string; estimatedCompletionTime: string }> {
    const payload = { ...(body ?? {}), scope: body?.scope ?? 'PLATFORM_FULL' };
    const created = await this.service.trigger(resolveVerifiedSuperadminActor(req), payload);
    return {
      ...created,
      snapshotId: created.id,
      estimatedCompletionTime: created.status === 'COMPLETED' ? 'Completed' : 'Pending',
    };
  }

  @ApiOperation({ summary: 'DELETE backup-operations (schedules/:id)' })
  @ApiParam({ name: 'id', description: 'Backup schedule UUID.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Schedule soft-deleted.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Backup schedule not found.' })
  @Delete('schedules/:id')
  async deleteSchedule(
    @Req() req: SuperadminRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<{ id: string; deleted: true; deletedAt: string }> {
    return this.service.deleteSchedule(resolveVerifiedSuperadminActor(req), id);
  }
}
