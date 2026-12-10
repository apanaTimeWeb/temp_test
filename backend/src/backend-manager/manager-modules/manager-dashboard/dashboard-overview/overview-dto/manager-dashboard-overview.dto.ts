// RESPONSIBILITY: Validated query DTO for manager dashboard overview.
// FLOW: ManagerDashboardOverviewQueryController -> ManagerDashboardOverviewQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerDashboardOverviewQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID filter within the tenant.' })
  @IsOptional()
  @IsUUID('4')
  branchId?: string;
}
