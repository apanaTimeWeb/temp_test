// RESPONSIBILITY: Validated DTOs with Swagger metadata for staff leave requests and list queries.
// FLOW: controllers -> service -> admin-staff-attendance-extra.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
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

const trimStr = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);

export class AdminStaffLeaveCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  staffId!: string;

  @ApiProperty({ example: '2026-12-10' })
  @Transform(trimStr)
  @IsDateString()
  fromDate!: string;

  @ApiProperty({ example: '2026-12-12' })
  @Transform(trimStr)
  @IsDateString()
  toDate!: string;

  @ApiProperty({ enum: ADMIN_STAFF_LEAVE_TYPE_VALUES })
  @IsIn(ADMIN_STAFF_LEAVE_TYPE_VALUES)
  leaveType!: AdminStaffLeaveType;

  @ApiProperty({ example: 3 })
  @IsInt()
  @Min(1)
  @Max(366)
  daysCount!: number;

  @ApiProperty({ example: 'Family function out of station' })
  @Transform(trimStr)
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  reason!: string;
}

export class AdminStaffLeaveDecisionDto {
  @ApiProperty({ enum: ADMIN_STAFF_LEAVE_DECISION_VALUES })
  @IsIn(ADMIN_STAFF_LEAVE_DECISION_VALUES)
  status!: 'APPROVED' | 'REJECTED';
}

export class AdminStaffAttendanceListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  staffId?: string;

  @ApiPropertyOptional({ example: '2026-12-07' })
  @IsOptional()
  @Transform(trimStr)
  @IsDateString()
  attendanceDate?: string;

  @ApiPropertyOptional({ enum: ADMIN_STAFF_ATTENDANCE_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_STAFF_ATTENDANCE_STATUS_VALUES)
  status?: AdminStaffAttendanceStatus;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class AdminStaffRosterListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;
}

export class AdminStaffLeavesListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['PENDING', 'APPROVED', 'REJECTED'] })
  @IsOptional()
  @IsIn(['PENDING', 'APPROVED', 'REJECTED'])
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export class AdminStaffAttendanceOptionsQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;
}
