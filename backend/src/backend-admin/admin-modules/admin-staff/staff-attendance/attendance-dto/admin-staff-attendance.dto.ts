// RESPONSIBILITY: Validated DTOs with Swagger metadata for staff attendance, roster & leave requests.
// FLOW: AdminStaffAttendanceCommandController | AdminStaffAttendanceQueryController | AdminStaffAttendanceService -> AdminStaffAttendanceMarkDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  ArrayNotEmpty,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_STAFF_ATTENDANCE_STATUS_VALUES,
  ADMIN_STAFF_LEAVE_DECISION_VALUES,
  ADMIN_STAFF_LEAVE_TYPE_VALUES,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-constants/admin-staff-attendance.constants.js';

import type {
  AdminStaffAttendanceStatus,
  AdminStaffLeaveType,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';

export class AdminStaffAttendanceMarkDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  staffId!: string;

  @ApiProperty({ example: '2026-12-07' })
  @IsDateString()
  attendanceDate!: string;

  @ApiProperty({ enum: ADMIN_STAFF_ATTENDANCE_STATUS_VALUES })
  @IsIn(ADMIN_STAFF_ATTENDANCE_STATUS_VALUES)
  status!: AdminStaffAttendanceStatus;

  @ApiPropertyOptional({ example: 'Morning Shift' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  shiftName?: string;

  @ApiPropertyOptional({ example: 'MORNING' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  shiftType?: string;

  @ApiPropertyOptional({ example: '07:00 AM - 03:00 PM' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  shiftTiming?: string;

  @ApiPropertyOptional({ example: '8.00' })
  @IsOptional()
  @IsString()
  @MaxLength(12)
  totalHours?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  checkInAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  checkOutAt?: string;
}

export class AdminStaffAttendanceRegularizeDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  staffId!: string;

  @ApiProperty({ example: '2026-12-07' })
  @IsDateString()
  attendanceDate!: string;

  @ApiProperty({ enum: ADMIN_STAFF_ATTENDANCE_STATUS_VALUES })
  @IsIn(ADMIN_STAFF_ATTENDANCE_STATUS_VALUES)
  status!: AdminStaffAttendanceStatus;

  @ApiProperty({ example: 'Biometric device offline during morning check-in' })
  @IsString()
  @MaxLength(255)
  regularizationNote!: string;

  @ApiPropertyOptional({ example: '8.00' })
  @IsOptional()
  @IsString()
  @MaxLength(12)
  totalHours?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  checkInAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  checkOutAt?: string;
}

export class AdminStaffRosterUpsertDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  staffId!: string;

  @ApiProperty({ example: 'MORNING' })
  @IsString()
  @MaxLength(32)
  shiftType!: string;

  @ApiProperty({ example: '07:00 AM - 03:00 PM' })
  @IsString()
  @MaxLength(64)
  timing!: string;

  @ApiProperty({ example: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  daysActive!: string[];
}

export { AdminStaffLeaveCreateDto, AdminStaffLeaveDecisionDto, AdminStaffAttendanceListQueryDto } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-dto/admin-staff-attendance-extra.dto.js';
