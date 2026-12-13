// RESPONSIBILITY: Validated DTOs with Swagger metadata for WhatsApp templates.
// FLOW: AdminCommunicationWhatsappTemplatesCommandController | AdminCommunicationWhatsappTemplatesQueryController | AdminCommunicationWhatsappTemplatesService -> AdminCommunicationWhatsappTemplateCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { ADMIN_WA_DISPATCH_MODE_VALUES } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-constants/admin-communication-whatsapp-templates.constants.js';

import type { AdminWhatsappDispatchModeType } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';

export class AdminCommunicationWhatsappTemplateCreateDto {
  @ApiProperty({ example: 'fee_reminder' })
  @IsString()
  @MaxLength(64)
  templateKey!: string;

  @ApiProperty({ example: 'Monthly Fee Reminder' })
  @IsString()
  @MaxLength(120)
  title!: string;

  @ApiPropertyOptional({ example: 'Finance' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({ example: '💬' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  icon?: string;

  @ApiProperty({ example: 'Hi {{name}}, your library fee of ₹{{amount}} is due on {{dueDate}}.' })
  @IsString()
  @MaxLength(4000)
  body!: string;

  @ApiPropertyOptional({ example: 'admin.finance.payment_due' })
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
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(16)
  icon?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  body?: string;

  @ApiPropertyOptional()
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
  @ApiPropertyOptional({ example: 'Finance' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({ enum: ADMIN_WA_DISPATCH_MODE_VALUES })
  @IsOptional()
  @IsIn(ADMIN_WA_DISPATCH_MODE_VALUES)
  dispatchMode?: AdminWhatsappDispatchModeType;

  @ApiPropertyOptional({ example: 'rag' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  format?: string;
  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}
