// RESPONSIBILITY: Validated and sanitized DTOs for manager WhatsApp templates.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, MaxLength, Min } from 'class-validator';

import {
  MANAGER_WHATSAPP_TEMPLATES_LIMITS,
  MANAGER_WHATSAPP_TEMPLATE_DISPATCH_MODES,
  type ManagerWhatsappTemplateDispatchMode,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-constants/manager-communication-whatsapp-templates.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim();
}

function sanitizeOptionalText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = sanitizeText(value) as string;
  return clean.length > 0 ? clean : undefined;
}

export class ManagerWhatsappTemplatesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_WHATSAPP_TEMPLATES_LIMITS.CATEGORY_MAX })
  @Transform(({ value }) => sanitizeOptionalText(value))
  @IsOptional() @IsString() @MaxLength(MANAGER_WHATSAPP_TEMPLATES_LIMITS.CATEGORY_MAX)
  category?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_WHATSAPP_TEMPLATES_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptionalText(value))
  @IsOptional() @IsString() @MaxLength(MANAGER_WHATSAPP_TEMPLATES_LIMITS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsString() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class ManagerWhatsappTemplatePreviewQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_WHATSAPP_TEMPLATES_LIMITS.STUDENT_NAME_MAX })
  @Transform(({ value }) => sanitizeOptionalText(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_WHATSAPP_TEMPLATES_LIMITS.STUDENT_NAME_MAX)
  studentName?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_WHATSAPP_TEMPLATES_LIMITS.AMOUNT_MAX })
  @Transform(({ value }) => sanitizeOptionalText(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_WHATSAPP_TEMPLATES_LIMITS.AMOUNT_MAX)
  amount?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @Transform(({ value }) => sanitizeOptionalText(value)) @IsOptional() @IsString() @MaxLength(64)
  dueDate?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @Transform(({ value }) => sanitizeOptionalText(value)) @IsOptional() @IsString() @MaxLength(120)
  planName?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @Transform(({ value }) => sanitizeOptionalText(value)) @IsOptional() @IsString() @MaxLength(120)
  libraryName?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @Transform(({ value }) => sanitizeOptionalText(value)) @IsOptional() @IsString() @MaxLength(64)
  seat?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @Transform(({ value }) => sanitizeOptionalText(value)) @IsOptional() @IsString() @MaxLength(32)
  phone?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class UpdateManagerWhatsappTemplateDto {
  @ApiProperty({ maxLength: MANAGER_WHATSAPP_TEMPLATES_LIMITS.BODY_MAX })
  @Transform(({ value }) => sanitizeText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_WHATSAPP_TEMPLATES_LIMITS.BODY_MAX)
  body!: string;

  @ApiPropertyOptional({ maxLength: MANAGER_WHATSAPP_TEMPLATES_LIMITS.TITLE_MAX })
  @Transform(({ value }) => sanitizeOptionalText(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_WHATSAPP_TEMPLATES_LIMITS.TITLE_MAX)
  title?: string;

  @ApiPropertyOptional({ enum: MANAGER_WHATSAPP_TEMPLATE_DISPATCH_MODES })
  @IsOptional()
  @IsString()
  @IsIn(MANAGER_WHATSAPP_TEMPLATE_DISPATCH_MODES)
  dispatchMode?: ManagerWhatsappTemplateDispatchMode;

  @ApiProperty({ minimum: 0, description: 'Required expected row revision for optimistic locking' })
  @IsInt()
  @Min(0)
  expectedRevision!: number;
}

export class ResetManagerWhatsappTemplateDto {
  @ApiProperty({ minimum: 0, description: 'Required expected row revision for optimistic locking' })
  @IsInt()
  @Min(0)
  expectedRevision!: number;
}

export class SendTestManagerWhatsappTemplateDto {
  @ApiProperty({ example: '9876543210' })
  @Transform(({ value }) => sanitizeText(value))
  @IsString()
  @IsNotEmpty()
  @Matches(/^[6-9]\d{9}$/, { message: 'Valid 10-digit Indian mobile number is required' })
  phone!: string;

  @ApiPropertyOptional({ maxLength: MANAGER_WHATSAPP_TEMPLATES_LIMITS.RENDERED_MAX })
  @Transform(({ value }) => sanitizeOptionalText(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_WHATSAPP_TEMPLATES_LIMITS.RENDERED_MAX)
  renderedMessage?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;
}
