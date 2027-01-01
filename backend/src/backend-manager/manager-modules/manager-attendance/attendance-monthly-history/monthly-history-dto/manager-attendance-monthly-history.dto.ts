// RESPONSIBILITY: Validated and sanitized query DTO for manager monthly attendance history (Rules 3, 37, 46).
// FLOW: HTTP query -> ManagerAttendanceMonthlyHistoryQueryDto -> Controller -> Service

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

export class ManagerAttendanceMonthlyHistoryQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (403 if outside JWT branch scope)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ description: 'Optional member UUID filter' })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  smartId?: string;

  @ApiPropertyOptional({ example: '2026-12' })
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'month must be in YYYY-MM format' })
  month?: string;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'startDate must be in YYYY-MM-DD format' })
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'endDate must be in YYYY-MM-DD format' })
  endDate?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
