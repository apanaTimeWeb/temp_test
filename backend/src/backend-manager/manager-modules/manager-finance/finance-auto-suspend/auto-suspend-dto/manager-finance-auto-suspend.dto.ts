// RESPONSIBILITY: Validated DTOs for manager finance auto-suspend.
// FLOW: ManagerFinanceAutoSuspendCommandController | ManagerFinanceAutoSuspendQueryController | ManagerFinanceAutoSuspendRepository | ManagerFinanceAutoSuspendService -> ManagerAutoSuspendQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerAutoSuspendQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}

export class ManagerAutoSuspendActionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}
