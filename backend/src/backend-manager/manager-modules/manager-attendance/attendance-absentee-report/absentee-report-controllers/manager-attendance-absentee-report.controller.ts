// RESPONSIBILITY: Query & Command controllers for manager absentee report (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapManagerAttendanceAbsenteeReportListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-mappers/manager-attendance-absentee-report-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_ABSENTEE_REPORT_RATE_TIERS } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-constants/manager-attendance-absentee-report.constants.js';
import type { ManagerAbsenteeReportRowDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-domain/manager-attendance-absentee-report.domain.js';
import {
  ManagerAbsenteeReportQueryDto,
  NotifyAbsenteeParentDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-dto/manager-attendance-absentee-report.dto.js';
import { ManagerAttendanceAbsenteeReportService } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-services/manager-attendance-absentee-report.service.js';

@ApiTags('Manager Attendance - Absentee Report')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/attendance/absentee-report')
export class ManagerAttendanceAbsenteeReportQueryController {
  constructor(private readonly service: ManagerAttendanceAbsenteeReportService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ABSENTEE_REPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List consecutive absentee members with parent contact and notification status' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listAbsentees(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerAbsenteeReportQueryDto,
  ): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain[]>> {
    return this.service.listAbsentees(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ABSENTEE_REPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export consecutive absentee report as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerAbsenteeReportQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }
}

@ApiTags('Manager Attendance - Absentee Report')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/attendance/absentee-report')
export class ManagerAttendanceAbsenteeReportCommandController {
  constructor(private readonly service: ManagerAttendanceAbsenteeReportService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('send-alerts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ABSENTEE_REPORT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Send batch parent notifications for all unnotified absentees' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  sendAlerts(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerAbsenteeReportQueryDto,
  ): Promise<ApiSuccess<{ notifiedCount: number }>> {
    return this.service.sendAlerts(gymId, query);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':memberId/notify-parent')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ABSENTEE_REPORT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Mark parent notified for a consecutive absentee member' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  notifyParent(
    @ManagerTenantId() gymId: string | undefined,
    @Param('memberId') memberId: string,
    @Body() _dto: NotifyAbsenteeParentDto,
  ): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain>> {
    return this.service.notifyParent(gymId, memberId);
  }
}
