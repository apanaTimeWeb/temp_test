// RESPONSIBILITY: Validated DTOs for manager staff attendance punch/leave endpoints (S23 #1b).
// FLOW: HTTP -> ValidationPipe -> ManagerAttendanceStaffCommandController

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import {
  MANAGER_ATTENDANCE_STAFF_LEAVE_TYPES,
  MANAGER_ATTENDANCE_STAFF_STATUSES,
  type ManagerStaffAttendanceStatus,
  type ManagerStaffLeaveType,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-constants/manager-attendance-staff.constants.js';

const trimStr = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class ManagerStaffAttendanceQueryDto {
  @ApiPropertyOptional({ example: '2026-12-25' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  declare date?: string;
}

export class ManagerStaffPunchDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare staffId: string;

  @ApiProperty({ example: '2026-12-25' })
  @Transform(trimStr)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'attendanceDate must be YYYY-MM-DD' })
  declare attendanceDate: string;

  @ApiProperty({ enum: ['CHECK_IN', 'CHECK_OUT', 'MARK'] })
  @IsEnum(['CHECK_IN', 'CHECK_OUT', 'MARK'])
  declare action: 'CHECK_IN' | 'CHECK_OUT' | 'MARK';

  @ApiPropertyOptional({ enum: MANAGER_ATTENDANCE_STAFF_STATUSES })
  @IsOptional()
  @IsEnum(MANAGER_ATTENDANCE_STAFF_STATUSES)
  declare status?: ManagerStaffAttendanceStatus;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(80)
  declare shiftName?: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(255)
  declare note?: string;
}

export class ManagerStaffLeaveCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare staffId: string;

  @ApiProperty({ example: '2026-12-26' })
  @Transform(trimStr)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  declare fromDate: string;

  @ApiProperty({ example: '2026-12-27' })
  @Transform(trimStr)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  declare toDate: string;

  @ApiProperty({ enum: MANAGER_ATTENDANCE_STAFF_LEAVE_TYPES })
  @IsEnum(MANAGER_ATTENDANCE_STAFF_LEAVE_TYPES)
  declare leaveType: ManagerStaffLeaveType;

  @ApiProperty({ minimum: 1, maximum: 60 })
  @IsInt()
  @Min(1)
  @Max(60)
  declare daysCount: number;

  @ApiProperty({ minLength: 3, maxLength: 255 })
  @Transform(trimStr)
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  declare reason: string;
}
