// RESPONSIBILITY: Validated DTOs with Swagger metadata for WhatsApp dispatch logs.
// FLOW: AdminCommunicationWhatsappLogsCommandController | AdminCommunicationWhatsappLogsQueryController | AdminCommunicationWhatsappLogsService -> AdminCommunicationWhatsappLogCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { ADMIN_WA_DELIVERY_STATUS_VALUES } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-constants/admin-communication-whatsapp-logs.constants.js';

import type { AdminWhatsappDeliveryStatusType } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.js';

export class AdminCommunicationWhatsappLogCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  templateId?: string;

  @ApiProperty({ example: '+919876543210' })
  @IsString()
  @MaxLength(32)
  recipientPhone!: string;

  @ApiPropertyOptional({ enum: ADMIN_WA_DELIVERY_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_WA_DELIVERY_STATUS_VALUES)
  status?: AdminWhatsappDeliveryStatusType;

  @ApiPropertyOptional({ example: 'fee_reminder' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  messageType?: string;

  @ApiPropertyOptional({ example: 'auto_api_single' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  dispatchMode?: string;

  @ApiPropertyOptional({ example: 'Hi Rahul, your fee receipt #REC-101 is generated.' })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  messageContent?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(128)
  providerMessageId?: string;
}

export class AdminCommunicationWhatsappLogStatusDto {
  @ApiProperty({ enum: ADMIN_WA_DELIVERY_STATUS_VALUES })
  @IsIn(ADMIN_WA_DELIVERY_STATUS_VALUES)
  status!: AdminWhatsappDeliveryStatusType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  errorMessage?: string;

  @ApiPropertyOptional()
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

  @ApiPropertyOptional({ example: 'fee_reminder' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  messageType?: string;

  @ApiPropertyOptional({ example: 'auto_api_single' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  dispatchMode?: string;

  @ApiPropertyOptional({ example: '2026-01-01' })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  dateTo?: string;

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
