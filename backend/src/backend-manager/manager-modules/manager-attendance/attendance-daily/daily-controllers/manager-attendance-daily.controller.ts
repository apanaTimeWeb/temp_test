// RESPONSIBILITY: Query & Command controllers for manager daily attendance (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_ATTENDANCE_DAILY_RATE_TIERS } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';
import type { ManagerAttendanceDailyRecordDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-domain/manager-attendance-daily.domain.js';
import {
  BulkMarkManagerDailyAttendanceDto,
  ManagerAttendanceDailyQueryDto,
  MarkManagerDailyAttendanceDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-dto/manager-attendance-daily.dto.js';
import { ManagerAttendanceDailyService } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-services/manager-attendance-daily.service.js';

@ApiTags('Manager Attendance - Daily')
@Controller('api/v1/manager/attendance/daily')
export class ManagerAttendanceDailyQueryController {
  constructor(private readonly service: ManagerAttendanceDailyService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_DAILY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List daily member attendance records' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listDailyAttendance(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerAttendanceDailyQueryDto,
  ): Promise<ApiSuccess<ManagerAttendanceDailyRecordDomain[]>> {
    return this.service.listDailyAttendance(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_DAILY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export daily attendance register as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerAttendanceDailyQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }
}

@ApiTags('Manager Attendance - Daily')
@Controller('api/v1/manager/attendance/daily')
export class ManagerAttendanceDailyCommandController {
  constructor(private readonly service: ManagerAttendanceDailyService) {}

  @Post('mark')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_DAILY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Mark or update daily attendance for a single member' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  markAttendance(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: MarkManagerDailyAttendanceDto,
  ): Promise<ApiSuccess<ManagerAttendanceDailyRecordDomain>> {
    return this.service.markAttendance(gymId, dto);
  }

  @Post('bulk-mark')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_DAILY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Bulk mark daily attendance for multiple members in a single transaction' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  bulkMarkAttendance(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: BulkMarkManagerDailyAttendanceDto,
  ): Promise<ApiSuccess<ManagerAttendanceDailyRecordDomain[]>> {
    return this.service.bulkMarkAttendance(gymId, dto);
  }
}
