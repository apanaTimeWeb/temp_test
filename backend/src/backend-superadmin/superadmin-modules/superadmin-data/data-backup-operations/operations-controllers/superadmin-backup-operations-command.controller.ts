// RESPONSIBILITY: HTTP command boundary of backup-operations with DTO validation, idempotency, and schedule lifecycle delegation.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminIdempotencyInterceptor -> SuperadminValidationPipe -> SuperadminBackupOperationsCommandController

import { Body, Controller, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_BACKUP_OPERATIONS_ROUTE_PREFIXES } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';
import { SuperadminBackupOperationsCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-command-response.dto.js';
import { SuperadminBackupOperationsFullPlatformBackupRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-full-platform-backup-request.dto.js';
import { SuperadminBackupOperationsScheduleCreateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-schedule-create-request.dto.js';
import { SuperadminBackupOperationsScheduleUpdateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-schedule-update-request.dto.js';
import { SuperadminBackupOperationsService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-services/superadmin-backup-operations.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - backup-operations')
@Controller([...SUPERADMIN_BACKUP_OPERATIONS_ROUTE_PREFIXES])
export class SuperadminBackupOperationsCommandController {
  constructor(private readonly service: SuperadminBackupOperationsService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST backup-operations (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: SuperadminBackupOperationsCommandResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid backup trigger payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post()
  async trigger(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: SuperadminBackupOperationsFullPlatformBackupRequestDto,
  ): Promise<SuperadminBackupOperationsCommandResponseDto> {
    return this.service.trigger(resolveVerifiedSuperadminActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST backup-operations (schedules)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: SuperadminBackupOperationsCommandResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid backup schedule payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post('schedules')
  async createSchedule(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: SuperadminBackupOperationsScheduleCreateRequestDto,
  ): Promise<SuperadminBackupOperationsCommandResponseDto> {
    return this.service.createSchedule(resolveVerifiedSuperadminActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'PATCH backup-operations (schedules/:id)' })
  @ApiResponse({ status: HttpStatus.OK, type: SuperadminBackupOperationsCommandResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid schedule ID or payload.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Backup schedule not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Patch('schedules/:id')
  async updateSchedule(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: SuperadminBackupOperationsScheduleUpdateRequestDto,
  ): Promise<SuperadminBackupOperationsCommandResponseDto> {
    return this.service.updateSchedule(resolveVerifiedSuperadminActor(req), id, body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'PATCH backup-operations (schedules/:id/toggle)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Schedule toggled.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid schedule ID.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Backup schedule not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Patch('schedules/:id/toggle')
  async toggleSchedule(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<{ id: string; isActive: boolean; scheduleId: string; enabled: boolean; status: string; toggledAt: string; actorId: string }> {
    const res = await this.service.toggleSchedule(resolveVerifiedSuperadminActor(req), id);
    return {
      ...res,
      id: res.scheduleId,
      isActive: res.enabled,
    };
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST backup-operations (full-platform-backup)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: SuperadminBackupOperationsCommandResponseDto })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post('full-platform-backup')
  async triggerFullBackup(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body?: SuperadminBackupOperationsFullPlatformBackupRequestDto,
  ): Promise<SuperadminBackupOperationsCommandResponseDto & { snapshotId: string; estimatedCompletionTime: string }> {
    const payload = body && Object.keys(body).length > 0 ? { scope: body.scope ?? 'PLATFORM_FULL', ...body } : { scope: 'PLATFORM_FULL' };
    const created = await this.service.trigger(resolveVerifiedSuperadminActor(req), payload);
    return {
      ...created,
      snapshotId: created.id,
      estimatedCompletionTime: '2 minutes',
    };
  }
}
