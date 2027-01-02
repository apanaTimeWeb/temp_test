// RESPONSIBILITY: Validated and sanitized DTOs for manager absentee report (Rules 3, 37, 46, 95).
// FLOW: HTTP payload/query -> DTOs -> Controller -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

export class ManagerAbsenteeReportQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (403 if outside JWT branch scope)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1, maximum: 365 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  minDays?: number;

  @ApiPropertyOptional({ maxLength: 255 })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(255)
  shift?: string;

  @ApiPropertyOptional({ enum: ['all', 'pending', 'notified'] })
  @IsOptional()
  @IsIn(['all', 'pending', 'notified'])
  alertStatus?: 'all' | 'pending' | 'notified';

  @ApiPropertyOptional({ enum: ['all', 'unexcused_risk', 'on_leave'] })
  @IsOptional()
  @IsIn(['all', 'unexcused_risk', 'on_leave'])
  leaveStatus?: 'all' | 'unexcused_risk' | 'on_leave';

  @ApiPropertyOptional({ enum: ['all', 'today', 'this_week', 'this_month', 'custom'] })
  @IsOptional()
  @IsIn(['all', 'today', 'this_week', 'this_month', 'custom'])
  timeHorizon?: 'all' | 'today' | 'this_week' | 'this_month' | 'custom';

  @ApiPropertyOptional({ description: 'YYYY-MM-DD lower bound for last seen date' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  fromDate?: string;

  @ApiPropertyOptional({ description: 'YYYY-MM-DD upper bound for last seen date' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  toDate?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class NotifyAbsenteeParentDto {
  @ApiPropertyOptional({ maxLength: 500 })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string;
}

export class SetAbsenteeExcusedLeaveDto {
  @ApiProperty({ description: 'Whether the member absence is excused' })
  @IsBoolean()
  excused!: boolean;

  @ApiPropertyOptional({ maxLength: 255 })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(255)
  leaveReason?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  leaveDuration?: string;
}
