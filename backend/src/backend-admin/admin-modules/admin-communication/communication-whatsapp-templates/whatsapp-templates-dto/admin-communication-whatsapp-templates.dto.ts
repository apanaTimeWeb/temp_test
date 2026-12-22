// RESPONSIBILITY: Validated DTOs with Swagger metadata aligned to live public.admin_whatsapp_templates schema.
// FLOW: controllers | service -> admin-communication-whatsapp-templates.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_WA_DISPATCH_MODE_VALUES,
  ADMIN_WA_TEMPLATES_FORMAT_VALUES,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-constants/admin-communication-whatsapp-templates.constants.js';

import type { AdminWhatsappDispatchModeType } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';

export class AdminCommunicationWhatsappTemplateCreateDto {
  @ApiProperty({ example: 'fee_reminder', maxLength: 64 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  templateKey!: string;

  @ApiProperty({ example: 'Monthly Fee Reminder', maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title!: string;

  @ApiPropertyOptional({ example: 'Finance', maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({ example: '💬', maxLength: 16 })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  icon?: string;

  @ApiProperty({ example: 'Hi {name}, your library fee of Rs.{amount} is due on {duedate}.', maxLength: 4000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  body!: string;

  @ApiPropertyOptional({ example: 'FINANCE.PAYMENT.DUE', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  triggerEvent?: string;

  @ApiPropertyOptional({ enum: ADMIN_WA_DISPATCH_MODE_VALUES })
  @IsOptional()
  @IsIn(ADMIN_WA_DISPATCH_MODE_VALUES)
  dispatchMode?: AdminWhatsappDispatchModeType;
}

export class AdminCommunicationWhatsappTemplateUpdateDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({ maxLength: 16 })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  icon?: string;

  @ApiPropertyOptional({ maxLength: 4000 })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  body?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  triggerEvent?: string;

  @ApiPropertyOptional({ enum: ADMIN_WA_DISPATCH_MODE_VALUES })
  @IsOptional()
  @IsIn(ADMIN_WA_DISPATCH_MODE_VALUES)
  dispatchMode?: AdminWhatsappDispatchModeType;
}

export class AdminCommunicationWhatsappTemplatesListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'Finance', maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({ enum: ADMIN_WA_DISPATCH_MODE_VALUES })
  @IsOptional()
  @IsIn(ADMIN_WA_DISPATCH_MODE_VALUES)
  dispatchMode?: AdminWhatsappDispatchModeType;

  @ApiPropertyOptional({ enum: ADMIN_WA_TEMPLATES_FORMAT_VALUES, example: 'rag' })
  @IsOptional()
  @IsIn(ADMIN_WA_TEMPLATES_FORMAT_VALUES)
  format?: (typeof ADMIN_WA_TEMPLATES_FORMAT_VALUES)[number];

  @ApiPropertyOptional({ example: '', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}
