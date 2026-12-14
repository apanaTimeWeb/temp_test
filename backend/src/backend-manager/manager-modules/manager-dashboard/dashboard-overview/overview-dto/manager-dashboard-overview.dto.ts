// RESPONSIBILITY: Validated query DTO for manager dashboard overview.
// FLOW: ManagerDashboardOverviewQueryController -> ManagerDashboardOverviewQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerDashboardOverviewQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID filter within the tenant.' })
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';

  @ApiPropertyOptional({ description: 'Optional time range selector (today, week, month, all).' })
  @IsOptional()
  @IsString()
  timeRange?: string;
}
