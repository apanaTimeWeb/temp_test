// RESPONSIBILITY: Query & Command controllers for manager daily attendance (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_ATTENDANCE_DAILY_RATE_TIERS } from '../daily-constants/manager-attendance-daily.constants.ts';
import type { ManagerAttendanceDailyRecordDomain } from '../daily-domain/manager-attendance-daily.domain.ts';
import {
  BulkMarkManagerDailyAttendanceDto,
  ManagerAttendanceDailyQueryDto,
  MarkManagerDailyAttendanceDto,
} from '../daily-dto/manager-attendance-daily.dto.ts';
import { ManagerAttendanceDailyService } from '../daily-services/manager-attendance-daily.service.ts';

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
