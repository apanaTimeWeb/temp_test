// RESPONSIBILITY: Query DTO validation for superadmin-system-audit-logs.
// FLOW: HTTP Query -> ValidationPipe -> SuperadminSystemAuditLogsFilterDto -> Controller

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import { SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-constants/superadmin-system-audit-logs-constants.js';

export class SuperadminSystemAuditLogsFilterDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], description: 'Optional response format.' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';

  @ApiPropertyOptional({ description: 'Filter by operation/action name.', maxLength: SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_ACTION_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_ACTION_LENGTH)
  action?: string;

  @ApiPropertyOptional({ description: 'Filter by actor UUID or identifier.', maxLength: SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_ID_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_ID_LENGTH)
  actorId?: string;

  @ApiPropertyOptional({ description: 'Filter by library UUID.', maxLength: SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_ID_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_ID_LENGTH)
  libraryId?: string;

  @ApiPropertyOptional({ description: 'Free-text search over operation, actor, resource, or detail.', maxLength: SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ description: 'Filter logs on or after date (YYYY-MM-DD).', example: '2026-01-01' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'dateFrom must be YYYY-MM-DD' })
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'Filter logs on or before date (YYYY-MM-DD).', example: '2026-12-31' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'dateTo must be YYYY-MM-DD' })
  dateTo?: string;

  @ApiPropertyOptional({ default: SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.DEFAULT_PAGE, minimum: 1, maximum: SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ default: SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.DEFAULT_LIMIT, minimum: 1, maximum: SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_LIMIT)
  limit?: number;
}
