// RESPONSIBILITY: Sanitized query DTO aligned with live PG seat allocation history enum and widths.
// FLOW: controller -> ValidationPipe -> ManagerSeatsHistoryQueryDto -> service

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import {
  MANAGER_SEATS_HISTORY_LIMITS,
  MANAGER_SEATS_HISTORY_STATUSES,
} from '@/backend-manager/manager-modules/manager-seats/seats-history/history-constants/manager-seats-history.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
  return clean.length > 0 ? clean : undefined;
}

function normalizeUpper(value: unknown): unknown {
  const clean = sanitizeOptional(value);
  return typeof clean === 'string' ? clean.toUpperCase() : clean;
}

export class ManagerSeatsHistoryQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() branchId?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() seatId?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() memberId?: string;

  @ApiPropertyOptional({ enum: [...MANAGER_SEATS_HISTORY_STATUSES, 'ALL'] })
  @Transform(({ value }) => normalizeUpper(value))
  @IsOptional()
  @IsIn([...MANAGER_SEATS_HISTORY_STATUSES, 'ALL'])
  status?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_SEATS_HISTORY_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_SEATS_HISTORY_LIMITS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_SEATS_HISTORY_LIMITS.REASON_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_SEATS_HISTORY_LIMITS.REASON_MAX)
  reason?: string;

  @ApiPropertyOptional({ example: '2026-01-01' })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'dateFrom must be YYYY-MM-DD' })
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'dateTo must be YYYY-MM-DD' })
  dateTo?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
