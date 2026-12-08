// RESPONSIBILITY: Query & Command controllers for manager absentee report (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_ABSENTEE_REPORT_RATE_TIERS } from '../absentee-report-constants/manager-attendance-absentee-report.constants.ts';
import type { ManagerAbsenteeReportRowDomain } from '../absentee-report-domain/manager-attendance-absentee-report.domain.ts';
import {
  ManagerAbsenteeReportQueryDto,
  NotifyAbsenteeParentDto,
} from '../absentee-report-dto/manager-attendance-absentee-report.dto.ts';
import { ManagerAttendanceAbsenteeReportService } from '../absentee-report-services/manager-attendance-absentee-report.service.ts';

@ApiTags('Manager Attendance - Absentee Report')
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
@Controller('api/v1/manager/attendance/absentee-report')
export class ManagerAttendanceAbsenteeReportCommandController {
  constructor(private readonly service: ManagerAttendanceAbsenteeReportService) {}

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
