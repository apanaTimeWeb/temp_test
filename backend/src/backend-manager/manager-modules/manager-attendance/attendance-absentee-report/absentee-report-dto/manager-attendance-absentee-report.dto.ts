// RESPONSIBILITY: Validated and sanitized DTOs for manager absentee report (Rules 3, 37, 46, 95).
// FLOW: HTTP payload/query -> DTOs -> Controller -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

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
