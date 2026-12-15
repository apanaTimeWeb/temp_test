// RESPONSIBILITY: Validated query DTO for manager dashboard overview.
// FLOW: ManagerDashboardOverviewQueryController -> ManagerDashboardOverviewQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, Matches } from 'class-validator';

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

  @ApiPropertyOptional({ description: 'Optional time range selector (today, this_week, this_month, custom).' })
  @IsOptional()
  @IsString()
  timeRange?: string;

  @ApiPropertyOptional({ description: 'Optional custom start date (YYYY-MM-DD).' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'startDate must be YYYY-MM-DD' })
  startDate?: string;

  @ApiPropertyOptional({ description: 'Optional custom end date (YYYY-MM-DD).' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'endDate must be YYYY-MM-DD' })
  endDate?: string;
}
