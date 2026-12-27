// RESPONSIBILITY: Validated and sanitized DTOs aligned with live manager_member_attendances PG widths and enums (Rules 3, 37, 46, 95).
// FLOW: HTTP payload/query -> DTOs -> Controller -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsDateString, IsIn, IsInt,
  IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateIf, ValidateNested,
} from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import {
  MANAGER_ATTENDANCE_CHECK_IN_METHODS,
  MANAGER_ATTENDANCE_DAILY_LEAVE_REASON_MAX,
  MANAGER_ATTENDANCE_QUERY_STATUSES,
  MANAGER_ATTENDANCE_STATUSES,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';
import type {
  ManagerAttendanceCheckInMethodInput,
  ManagerAttendanceQueryStatusInput,
  ManagerAttendanceStatusInput,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';

function sanitizeText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

function normalizeUpper(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().toUpperCase().replace(/-/g, '_') : value;
}

const TIME_24H_RE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export class ManagerAttendanceDailyQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (403 if outside JWT branch scope)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ description: 'Attendance date (YYYY-MM-DD or ISO-8601)' })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiPropertyOptional({ description: 'Optional shift UUID filter' })
  @IsOptional()
  @IsUUID()
  shiftId?: string;

  @ApiPropertyOptional({ enum: MANAGER_ATTENDANCE_QUERY_STATUSES })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(MANAGER_ATTENDANCE_QUERY_STATUSES)
  status?: ManagerAttendanceQueryStatusInput;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class MarkManagerDailyAttendanceDto {
  @ApiProperty({ description: 'Target member UUID' })
  @IsUUID()
  memberId!: string;

  @ApiPropertyOptional({ description: 'Attendance date (YYYY-MM-DD or ISO-8601)' })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiProperty({ enum: MANAGER_ATTENDANCE_STATUSES })
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(MANAGER_ATTENDANCE_STATUSES)
  status!: ManagerAttendanceStatusInput;

  @ApiPropertyOptional({ maxLength: 16, description: 'HH:mm or HH:mm:ss (24h)' })
  @Transform(({ value }) => sanitizeText(value))
  @ValidateIf((_, v) => v !== undefined && v !== null && v !== '')
  @IsString()
  @MaxLength(16)
  @Matches(TIME_24H_RE, { message: 'inTime must be valid 24h HH:mm or HH:mm:ss' })
  inTime?: string;

  @ApiPropertyOptional({ maxLength: 16, description: 'HH:mm, HH:mm:ss, or empty string to clear checkout' })
  @Transform(({ value }) => sanitizeText(value))
  @ValidateIf((_, v) => v !== undefined && v !== null && v !== '')
  @IsString()
  @MaxLength(16)
  @Matches(TIME_24H_RE, { message: 'outTime must be valid 24h HH:mm or HH:mm:ss' })
  outTime?: string;

  @ApiPropertyOptional({ enum: MANAGER_ATTENDANCE_CHECK_IN_METHODS })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(MANAGER_ATTENDANCE_CHECK_IN_METHODS)
  checkInMethod?: ManagerAttendanceCheckInMethodInput;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  excused?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isOverstay?: boolean;

  @ApiPropertyOptional({ maxLength: MANAGER_ATTENDANCE_DAILY_LEAVE_REASON_MAX })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_ATTENDANCE_DAILY_LEAVE_REASON_MAX)
  leaveReason?: string;

  @ApiPropertyOptional({ description: 'When true on OVERSTAY, server applies canonical branch policy fine if configured' })
  @IsOptional()
  @IsBoolean()
  applyOverstayFine?: boolean;

  @ApiPropertyOptional({ description: 'Deprecated: arbitrary client fine rejected unless matching server policy' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(500000)
  overstayFineMinor?: number;
}

export class BulkMarkManagerDailyAttendanceDto {
  @ApiProperty({ type: [MarkManagerDailyAttendanceDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => MarkManagerDailyAttendanceDto)
  records!: MarkManagerDailyAttendanceDto[];
}
