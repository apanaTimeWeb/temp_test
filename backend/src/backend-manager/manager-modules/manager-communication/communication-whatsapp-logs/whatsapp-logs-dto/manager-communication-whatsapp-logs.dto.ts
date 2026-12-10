// RESPONSIBILITY: Validated DTOs for manager WhatsApp delivery logs.
// FLOW: ManagerCommunicationWhatsappLogsCommandController | ManagerCommunicationWhatsappLogsQueryController | ManagerCommunicationWhatsappLogsRepository | ManagerCommunicationWhatsappLogsService -> ManagerWhatsappLogsQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerWhatsappLogsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}
