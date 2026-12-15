// RESPONSIBILITY: Validated DTOs for manager absentee report.
// FLOW: ManagerAttendanceAbsenteeReportCommandController | ManagerAttendanceAbsenteeReportQueryController | ManagerAttendanceAbsenteeReportRepository | ManagerAttendanceAbsenteeReportService -> ManagerAbsenteeReportQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerAbsenteeReportQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1, maximum: 365 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  minDays?: number;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class NotifyAbsenteeParentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string;
}

export class SetAbsenteeExcusedLeaveDto {
  @ApiPropertyOptional()
  @IsBoolean()
  excused!: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  leaveReason?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  leaveDuration?: string;
}
