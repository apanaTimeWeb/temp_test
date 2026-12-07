// RESPONSIBILITY: Validated DTOs with Swagger metadata for WhatsApp templates.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { ADMIN_WA_DISPATCH_MODE_VALUES } from '../whatsapp-templates-constants/admin-communication-whatsapp-templates.constants.ts';
import type { AdminWhatsappDispatchModeType } from '../whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.ts';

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
