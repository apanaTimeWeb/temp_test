// RESPONSIBILITY: Query & Command controllers for manager absentee report (Rule 48).
// FLOW: HTTP request -> ManagerAttendanceAbsenteeReportCommandController -> ManagerAttendanceAbsenteeReportService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_ABSENTEE_REPORT_RATE_TIERS } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-constants/manager-attendance-absentee-report.constants.js';
import {
  ManagerAbsenteeReportQueryDto,
  NotifyAbsenteeParentDto,
  SetAbsenteeExcusedLeaveDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-dto/manager-attendance-absentee-report.dto.js';
import { ManagerAttendanceAbsenteeReportService } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-services/manager-attendance-absentee-report.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAbsenteeReportRowDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-domain/manager-attendance-absentee-report.domain.js';

@ApiTags('Manager Attendance - Absentee Report')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/attendance/absentee-report')
export class ManagerAttendanceAbsenteeReportCommandController {
  constructor(private readonly service: ManagerAttendanceAbsenteeReportService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('send-alerts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ABSENTEE_REPORT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Send batch parent notifications for all unnotified absentees' })
  sendAlerts(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAbsenteeReportQueryDto,
  ): Promise<ApiSuccess<{ notifiedCount: number }>> {
    return this.service.sendAlerts(libraryId, query);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':memberId/notify-parent')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ABSENTEE_REPORT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Mark parent notified for a consecutive absentee member' })
  notifyParent(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('memberId', new ParseUUIDPipe({ version: '4' })) memberId: string,
    @Body() _dto: NotifyAbsenteeParentDto,
  ): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain>> {
    return this.service.notifyParent(libraryId, memberId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':memberId/excused-leave')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ABSENTEE_REPORT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Persist excused leave or revoke excused status for an absentee member' })
  setExcusedLeave(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('memberId', new ParseUUIDPipe({ version: '4' })) memberId: string,
    @Body() dto: SetAbsenteeExcusedLeaveDto,
  ): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain>> {
    return this.service.setExcusedLeave(libraryId, memberId, dto);
  }
}
