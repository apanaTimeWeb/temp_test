// RESPONSIBILITY: Validated DTOs with strict YYYY-MM-DD, format enum, and Swagger metadata for WhatsApp logs.
// FLOW: controllers | service -> admin-communication-whatsapp-logs.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_WA_DELIVERY_STATUS_VALUES,
  ADMIN_WA_LOGS_DATE_RE,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-constants/admin-communication-whatsapp-logs.constants.js';

import type { AdminWhatsappDeliveryStatusType } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.js';

export class AdminCommunicationWhatsappLogCreateDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Optional branch UUID; defaults to authenticated branch or library primary branch' })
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

  @ApiProperty({ example: '+919876543210', maxLength: 32 })
  @IsString()
  @MaxLength(32)
  recipientPhone!: string;

  @ApiPropertyOptional({ enum: ADMIN_WA_DELIVERY_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_WA_DELIVERY_STATUS_VALUES)
  status?: AdminWhatsappDeliveryStatusType;

  @ApiPropertyOptional({ example: 'fee_reminder', description: 'Case-insensitive message type filter (e.g., fee_reminder, TEST_TEMPLATE)', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  messageType?: string;

  @ApiPropertyOptional({ example: 'auto_api_single', description: 'Case-insensitive dispatch mode (e.g., AUTO_API_SINGLE, MANUAL_FREE_WEB)', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  dispatchMode?: string;

  @ApiPropertyOptional({ example: 'Hi Rahul, your fee receipt #REC-101 is generated.', maxLength: 4000 })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  messageContent?: string;

  @ApiPropertyOptional({ maxLength: 128 })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  providerMessageId?: string;
}

export class AdminCommunicationWhatsappLogStatusDto {
  @ApiProperty({ enum: ADMIN_WA_DELIVERY_STATUS_VALUES })
  @IsIn(ADMIN_WA_DELIVERY_STATUS_VALUES)
  status!: AdminWhatsappDeliveryStatusType;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  errorMessage?: string;

  @ApiPropertyOptional({ maxLength: 128 })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  providerMessageId?: string;
}

export class AdminCommunicationWhatsappLogsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_WA_DELIVERY_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_WA_DELIVERY_STATUS_VALUES)
  status?: AdminWhatsappDeliveryStatusType;

  @ApiPropertyOptional({ example: 'fee_reminder', description: 'Case-insensitive message type filter (e.g., fee_reminder, TEST_TEMPLATE)', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  messageType?: string;

  @ApiPropertyOptional({ example: 'auto_api_single', description: 'Case-insensitive dispatch mode (e.g., AUTO_API_SINGLE, MANUAL_FREE_WEB)', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  dispatchMode?: string;

  @ApiPropertyOptional({ example: '2026-01-01', description: 'YYYY-MM-DD' })
  @IsOptional()
  @Matches(ADMIN_WA_LOGS_DATE_RE, { message: 'dateFrom must be YYYY-MM-DD' })
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'YYYY-MM-DD' })
  @IsOptional()
  @Matches(ADMIN_WA_LOGS_DATE_RE, { message: 'dateTo must be YYYY-MM-DD' })
  dateTo?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class AdminCommunicationWhatsappLogsSummaryQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;
}
