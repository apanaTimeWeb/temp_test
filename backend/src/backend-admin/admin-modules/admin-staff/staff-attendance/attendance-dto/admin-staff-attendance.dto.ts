// RESPONSIBILITY: Validated DTOs with Swagger metadata for staff attendance marking, regularization, and roster slots.
// FLOW: controllers -> service -> admin-staff-attendance.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize, ArrayNotEmpty, IsArray, IsDateString, IsIn, IsOptional,
  IsString, IsUUID, Matches, MaxLength, MinLength,
} from 'class-validator';

import {
  ADMIN_STAFF_ATTENDANCE_HOURS_RE,
  ADMIN_STAFF_ATTENDANCE_STATUS_VALUES,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-constants/admin-staff-attendance.constants.js';
import type { AdminStaffAttendanceStatus } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';

const trimStr = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);
const trimStrArr = ({ value }: { value: unknown }): unknown =>
  Array.isArray(value) ? value.map((item: unknown) => (typeof item === 'string' ? item.trim() : item)) : value;

export class AdminStaffAttendanceMarkDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  staffId!: string;

  @ApiProperty({ example: '2026-12-07' })
  @Transform(trimStr)
  @IsDateString()
  attendanceDate!: string;

  @ApiProperty({ enum: ADMIN_STAFF_ATTENDANCE_STATUS_VALUES })
  @IsIn(ADMIN_STAFF_ATTENDANCE_STATUS_VALUES)
  status!: AdminStaffAttendanceStatus;

  @ApiPropertyOptional({ example: 'Morning Shift' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(80)
  shiftName?: string;

  @ApiPropertyOptional({ example: 'MORNING' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(32)
  shiftType?: string;

  @ApiPropertyOptional({ example: '07:00 AM - 03:00 PM' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(64)
  shiftTiming?: string;

  @ApiPropertyOptional({ example: '8.00' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(12)
  @Matches(ADMIN_STAFF_ATTENDANCE_HOURS_RE, { message: 'totalHours must be a valid decimal hour string' })
  totalHours?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimStr)
  @IsDateString()
  checkInAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimStr)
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
  @Transform(trimStr)
  @IsDateString()
  attendanceDate!: string;

  @ApiProperty({ enum: ADMIN_STAFF_ATTENDANCE_STATUS_VALUES })
  @IsIn(ADMIN_STAFF_ATTENDANCE_STATUS_VALUES)
  status!: AdminStaffAttendanceStatus;

  @ApiProperty({ example: 'Biometric device offline during morning check-in' })
  @Transform(trimStr)
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  regularizationNote!: string;

  @ApiPropertyOptional({ example: '8.00' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(12)
  @Matches(ADMIN_STAFF_ATTENDANCE_HOURS_RE, { message: 'totalHours must be a valid decimal hour string' })
  totalHours?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimStr)
  @IsDateString()
  checkInAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimStr)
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
  @Transform(trimStr) @IsString() @MinLength(1) @MaxLength(32)
  shiftType!: string;

  @ApiProperty({ example: '07:00 AM - 03:00 PM' })
  @Transform(trimStr) @IsString() @MinLength(1) @MaxLength(64)
  timing!: string;

  @ApiProperty({ example: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] })
  @Transform(trimStrArr) @IsArray() @ArrayNotEmpty() @ArrayMaxSize(7)
  @IsString({ each: true }) @MinLength(1, { each: true }) @MaxLength(16, { each: true })
  daysActive!: string[];
}
