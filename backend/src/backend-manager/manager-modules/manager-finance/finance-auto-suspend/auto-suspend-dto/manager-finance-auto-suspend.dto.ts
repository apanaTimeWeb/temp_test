// RESPONSIBILITY: Validated and sanitized DTOs for manager finance auto-suspend.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import {
  MANAGER_AUTO_SUSPEND_LIMITS,
  MANAGER_AUTO_SUSPEND_MEMBER_STATUSES,
  type ManagerAutoSuspendMemberStatus,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-constants/manager-finance-auto-suspend.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim();
  return clean.length > 0 ? clean : undefined;
}

function normalizeStatus(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value.trim().toUpperCase();
  if (!clean || clean === 'ALL') return undefined;
  return clean;
}

export class ManagerAutoSuspendQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: MANAGER_AUTO_SUSPEND_MEMBER_STATUSES })
  @Transform(({ value }) => normalizeStatus(value))
  @IsOptional()
  @IsString()
  @IsIn(MANAGER_AUTO_SUSPEND_MEMBER_STATUSES)
  status?: ManagerAutoSuspendMemberStatus;

  @ApiPropertyOptional({ maxLength: MANAGER_AUTO_SUSPEND_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_AUTO_SUSPEND_LIMITS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class ManagerAutoSuspendActionDto {
  @ApiPropertyOptional({ maxLength: MANAGER_AUTO_SUSPEND_LIMITS.REASON_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_AUTO_SUSPEND_LIMITS.REASON_MAX)
  reason?: string;
}

export class ManagerAutoSuspendKioskCheckDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;
}
