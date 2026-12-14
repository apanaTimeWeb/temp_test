// RESPONSIBILITY: Validated DTOs for manager notification center.
// FLOW: ManagerCommunicationNotificationCenterCommandController | ManagerCommunicationNotificationCenterQueryController -> ManagerNotificationCenterQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerNotificationCenterQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
