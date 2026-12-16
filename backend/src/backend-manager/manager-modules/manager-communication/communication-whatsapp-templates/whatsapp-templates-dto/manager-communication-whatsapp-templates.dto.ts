// RESPONSIBILITY: Validated query DTOs for manager WhatsApp templates.
// FLOW: ManagerCommunicationWhatsappTemplatesQueryController | ManagerCommunicationWhatsappTemplatesRepository | ManagerCommunicationWhatsappTemplatesService -> ManagerWhatsappTemplatesQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerWhatsappTemplatesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class ManagerWhatsappTemplatePreviewQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  studentName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(32)
  amount?: string;
}

export class UpdateManagerWhatsappTemplateDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(1024)
  body!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;

  @ApiPropertyOptional({ enum: ['AUTO_API_SINGLE', 'MANUAL_FREE_WEB'] })
  @IsOptional()
  @IsString()
  @IsIn(['AUTO_API_SINGLE', 'MANUAL_FREE_WEB'])
  dispatchMode?: 'AUTO_API_SINGLE' | 'MANUAL_FREE_WEB';
}

export class SendTestManagerWhatsappTemplateDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @Matches(/^[6-9]\d{9}$/, { message: 'Valid 10-digit Indian mobile number is required' })
  phone!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1024)
  renderedMessage?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;
}
