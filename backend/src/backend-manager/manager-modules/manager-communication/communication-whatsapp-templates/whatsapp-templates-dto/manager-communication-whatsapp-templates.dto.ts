// RESPONSIBILITY: Validated query DTOs for manager WhatsApp templates.
// FLOW: ManagerCommunicationWhatsappTemplatesQueryController | ManagerCommunicationWhatsappTemplatesRepository | ManagerCommunicationWhatsappTemplatesService -> ManagerWhatsappTemplatesQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerWhatsappTemplatesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  category?: string;
}

export class ManagerWhatsappTemplatePreviewQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  studentName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  amount?: string;
}
