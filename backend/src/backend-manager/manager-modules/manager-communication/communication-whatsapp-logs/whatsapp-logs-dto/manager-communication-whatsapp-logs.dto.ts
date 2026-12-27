// RESPONSIBILITY: Validated and sanitized query DTO for manager WhatsApp delivery logs.
// FLOW: QueryController -> ValidationPipe -> ManagerWhatsappLogsQueryDto -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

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

function normalizeDispatchModeInput(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const cleaned = value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .split(',')
    .map((part) => part.trim().toUpperCase())
    .filter(Boolean)
    .join(',');
  return cleaned.length > 0 && cleaned !== 'ALL' ? cleaned : undefined;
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

  @ApiPropertyOptional({ maxLength: 32, description: 'Optional template messageType filter (e.g. welcome, fee_reminder, absentee, ptp, test_template)' })
  @Transform(({ value }) => sanitizeSearch(value))
  @IsOptional()
  @IsString()
  @MaxLength(32)
  messageType?: string;

  @ApiPropertyOptional({ maxLength: 64, description: 'Allowlisted dispatchMode filter (AUTO_API, AUTO_API_SINGLE, AUTO_API_BULK, MANUAL_FREE_WEB, UNKNOWN, or comma-separated)' })
  @Transform(({ value }) => normalizeDispatchModeInput(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_WHATSAPP_LOGS_LIMITS.DISPATCH_MODE_MAX)
  @Matches(/^(?:AUTO_API|AUTO_API_SINGLE|AUTO_API_BULK|MANUAL_FREE_WEB|UNKNOWN)(?:,(?:AUTO_API|AUTO_API_SINGLE|AUTO_API_BULK|MANUAL_FREE_WEB|UNKNOWN))*$/, {
    message: 'dispatchMode must be an allowlisted mode or comma-separated list',
  })
  dispatchMode?: string;

  @ApiPropertyOptional({ example: '2026-12-01', description: 'Inclusive start calendar date YYYY-MM-DD in tenant timezone' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'dateFrom must be YYYY-MM-DD' })
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'Inclusive end calendar date YYYY-MM-DD in tenant timezone' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'dateTo must be YYYY-MM-DD' })
  dateTo?: string;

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

export class BulkQueueWhatsappRecipientDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiProperty({ maxLength: 32 })
  @IsString()
  @MaxLength(32)
  recipientPhone!: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  messageContent?: string;
}

export class BulkQueueManagerWhatsappDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  templateId?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  messageType?: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  defaultMessageContent?: string;

  @ApiProperty({ type: [BulkQueueWhatsappRecipientDto], minItems: 1, maxItems: 100 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => BulkQueueWhatsappRecipientDto)
  recipients!: BulkQueueWhatsappRecipientDto[];
}

export class CreateManualWhatsappLogDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  templateId?: string;

  @ApiProperty({ maxLength: 32 })
  @Transform(({ value }) => sanitizeSearch(value))
  @IsString()
  @MaxLength(32)
  recipientPhone!: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @Transform(({ value }) => sanitizeSearch(value))
  @IsOptional()
  @IsString()
  @MaxLength(32)
  messageType?: string;

  @ApiProperty({ maxLength: 2000 })
  @Transform(({ value }) => sanitizeSearch(value))
  @IsString()
  @MaxLength(2000)
  messageContent!: string;

  @ApiPropertyOptional({ enum: ['QUEUED', 'SENT'], default: 'QUEUED' })
  @IsOptional()
  @IsString()
  @IsIn(['QUEUED', 'SENT'])
  status?: 'QUEUED' | 'SENT';
}
