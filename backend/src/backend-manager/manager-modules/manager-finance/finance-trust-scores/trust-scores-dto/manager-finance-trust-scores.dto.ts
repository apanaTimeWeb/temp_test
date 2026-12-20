// RESPONSIBILITY: Validated and sanitized query DTO aligned with live PG trust scores schema.
// FLOW: controller -> ValidationPipe -> ManagerTrustScoresQueryDto -> service

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import {
  MANAGER_TRUST_BADGES,
  MANAGER_TRUST_SCORES_LIMITS,
} from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-constants/manager-finance-trust-scores.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim();
  return clean.length > 0 ? clean : undefined;
}

function normalizeUpper(value: unknown): unknown {
  const clean = sanitizeOptional(value);
  return typeof clean === 'string' ? clean.toUpperCase() : clean;
}

export class ManagerTrustScoresQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: [...MANAGER_TRUST_BADGES, 'ALL'] })
  @Transform(({ value }) => normalizeUpper(value))
  @IsOptional()
  @IsString()
  @IsIn([...MANAGER_TRUST_BADGES, 'ALL'])
  badge?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_TRUST_SCORES_LIMITS.SHIFT_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_TRUST_SCORES_LIMITS.SHIFT_MAX)
  shift?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_TRUST_SCORES_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_TRUST_SCORES_LIMITS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
