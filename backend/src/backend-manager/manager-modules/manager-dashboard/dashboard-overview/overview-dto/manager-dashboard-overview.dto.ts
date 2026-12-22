// RESPONSIBILITY: Validated query DTO for manager dashboard overview.
// FLOW: QueryController -> ValidationPipe -> ManagerDashboardOverviewQueryDto -> service

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, Matches } from 'class-validator';

import {
  MANAGER_DASHBOARD_OVERVIEW_TIME_RANGES,
  type ManagerDashboardOverviewTimeRange,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function normalizeTimeRange(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value.trim().toLowerCase();
  return clean.length > 0 ? clean : undefined;
}

export class ManagerDashboardOverviewQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID filter within the tenant.', format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';

  @ApiPropertyOptional({ enum: MANAGER_DASHBOARD_OVERVIEW_TIME_RANGES })
  @Transform(({ value }) => normalizeTimeRange(value))
  @IsOptional()
  @IsString()
  @IsIn(MANAGER_DASHBOARD_OVERVIEW_TIME_RANGES)
  timeRange?: ManagerDashboardOverviewTimeRange;

  @ApiPropertyOptional({ description: 'Custom start date (YYYY-MM-DD).' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'startDate must be YYYY-MM-DD' })
  startDate?: string;

  @ApiPropertyOptional({ description: 'Custom end date (YYYY-MM-DD).' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'endDate must be YYYY-MM-DD' })
  endDate?: string;
}
