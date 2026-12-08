// RESPONSIBILITY: Validated DTOs for manager WhatsApp delivery logs.
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import { IsOptional, IsString, IsUUID } from 'class-validator';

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
