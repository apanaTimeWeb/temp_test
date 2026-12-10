// RESPONSIBILITY: Validated DTOs for manager absentee report.
// FLOW: ManagerAttendanceAbsenteeReportCommandController | ManagerAttendanceAbsenteeReportQueryController | ManagerAttendanceAbsenteeReportRepository | ManagerAttendanceAbsenteeReportService -> ManagerAbsenteeReportQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerAbsenteeReportQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  minDays?: number;
}

export class NotifyAbsenteeParentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  message?: string;
}
