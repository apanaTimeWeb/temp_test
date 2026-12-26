// RESPONSIBILITY: Validated and sanitized query DTO for manager WhatsApp delivery logs.
// FLOW: QueryController -> ValidationPipe -> ManagerWhatsappLogsQueryDto -> service

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import {
  MANAGER_WHATSAPP_LOGS_LIMITS,
  MANAGER_WHATSAPP_LOG_STATUS_ALIASES,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeSearch(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim();
  return clean.length > 0 ? clean : undefined;
}

function normalizeStatusInput(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim().toUpperCase();
  if (!trimmed || trimmed === 'ALL') return undefined;
  return MANAGER_WHATSAPP_LOG_STATUS_ALIASES[trimmed] ?? trimmed;
}

export class ManagerWhatsappLogsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['QUEUED', 'SENT', 'DELIVERED', 'READ', 'FAILED', 'PENDING', 'ERROR'] })
  @Transform(({ value }) => normalizeStatusInput(value))
  @IsOptional()
  @IsString()
  @IsIn(['QUEUED', 'SENT', 'DELIVERED', 'READ', 'FAILED'])
  @MaxLength(MANAGER_WHATSAPP_LOGS_LIMITS.STATUS_MAX)
  status?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_WHATSAPP_LOGS_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeSearch(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_WHATSAPP_LOGS_LIMITS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
