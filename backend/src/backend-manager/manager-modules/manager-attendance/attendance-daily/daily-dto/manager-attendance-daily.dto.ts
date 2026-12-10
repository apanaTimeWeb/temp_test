// RESPONSIBILITY: Validated DTOs for manager daily attendance queries and mark/bulk-mark commands.
// FLOW: ManagerAttendanceDailyCommandController | ManagerAttendanceDailyQueryController | ManagerAttendanceDailyRepository | ManagerAttendanceDailyService -> ManagerAttendanceDailyQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { MANAGER_ATTENDANCE_STATUSES } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';

export class ManagerAttendanceDailyQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  shiftId?: string;

  @ApiPropertyOptional({ enum: MANAGER_ATTENDANCE_STATUSES })
  @IsOptional()
  @IsIn(MANAGER_ATTENDANCE_STATUSES)
  status?: string;
}

export class MarkManagerDailyAttendanceDto {
  @ApiProperty()
  @IsUUID('4')
  memberId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiProperty({ enum: MANAGER_ATTENDANCE_STATUSES })
  @IsIn(MANAGER_ATTENDANCE_STATUSES)
  status!: (typeof MANAGER_ATTENDANCE_STATUSES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  inTime?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  outTime?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  checkInMethod?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  excused?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  leaveReason?: string;
}

export class BulkMarkManagerDailyAttendanceDto {
  @ApiProperty({ type: [MarkManagerDailyAttendanceDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => MarkManagerDailyAttendanceDto)
  records!: MarkManagerDailyAttendanceDto[];
}
