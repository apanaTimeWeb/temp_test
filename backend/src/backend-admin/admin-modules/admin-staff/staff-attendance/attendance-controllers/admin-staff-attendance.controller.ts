// RESPONSIBILITY: Query & command controllers for staff attendance, roster & leave requests (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_STAFF_ATTENDANCE_RATE_TIER } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-constants/admin-staff-attendance.constants.js';
import type {
  AdminStaffAttendanceRecordDomain,
  AdminStaffLeaveRequestDomain,
  AdminStaffRosterSlotDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';
import {
  AdminStaffAttendanceMarkDto,
  AdminStaffAttendanceRegularizeDto,
  AdminStaffLeaveCreateDto,
  AdminStaffLeaveDecisionDto,
  AdminStaffRosterUpsertDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-dto/admin-staff-attendance.dto.js';
import { AdminStaffAttendanceService } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-services/admin-staff-attendance.service.js';

@ApiTags('Admin Staff - Attendance & Roster')
@Controller(['api/v1/admin/staff_attendance', 'api/v1/admin/staff/attendance'])
export class AdminStaffAttendanceQueryController {
  constructor(private readonly service: AdminStaffAttendanceService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'List daily staff attendance records' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'staffId', required: false })
  @ApiQuery({ name: 'attendanceDate', required: false })
  @ApiQuery({ name: 'status', required: false })
  listAttendance(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('staffId') staffId?: string,
    @Query('attendanceDate') attendanceDate?: string,
    @Query('status') status?: string,
  ): Promise<ApiSuccess<AdminStaffAttendanceRecordDomain[]>> {
    return this.service.listAttendance(gymId, branchId, staffId, attendanceDate, status);
  }

  @Get('roster')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'List weekly staff shift roster slots' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listRoster(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminStaffRosterSlotDomain[]>> {
    return this.service.listRoster(gymId, branchId);
  }

  @Get('leaves')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'List staff leave requests' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  listLeaves(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
  ): Promise<ApiSuccess<AdminStaffLeaveRequestDomain[]>> {
    return this.service.listLeaves(gymId, branchId, status);
  }
}

@ApiTags('Admin Staff - Attendance & Roster')
@Controller(['api/v1/admin/staff_attendance', 'api/v1/admin/staff/attendance'])
export class AdminStaffAttendanceCommandController {
  constructor(private readonly service: AdminStaffAttendanceService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'Mark or update daily staff attendance' })
  @ApiHeader({ name: 'x-library-id', required: true })
  markAttendance(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminStaffAttendanceMarkDto,
  ): Promise<ApiSuccess<AdminStaffAttendanceRecordDomain>> {
    return this.service.markAttendance(gymId, body);
  }

  @Post('regularize')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'Regularize a staff attendance entry with audit note' })
  @ApiHeader({ name: 'x-library-id', required: true })
  regularizeAttendance(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminStaffAttendanceRegularizeDto,
  ): Promise<ApiSuccess<AdminStaffAttendanceRecordDomain>> {
    return this.service.regularizeAttendance(gymId, body);
  }

  @Post('roster')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'Assign weekly shift roster slot for staff member' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createRosterSlot(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminStaffRosterUpsertDto,
  ): Promise<ApiSuccess<AdminStaffRosterSlotDomain>> {
    return this.service.createRosterSlot(gymId, body);
  }

  @Post('leaves')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'Submit a staff leave request' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createLeaveRequest(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminStaffLeaveCreateDto,
  ): Promise<ApiSuccess<AdminStaffLeaveRequestDomain>> {
    return this.service.createLeaveRequest(gymId, body);
  }

  @Patch('leaves/:id/decision')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'Approve or reject a staff leave request' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  decideLeaveRequest(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminStaffLeaveDecisionDto,
  ): Promise<ApiSuccess<AdminStaffLeaveRequestDomain>> {
    return this.service.decideLeaveRequest(gymId, id, body);
  }
}
