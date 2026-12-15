// RESPONSIBILITY: Validated query DTO with Swagger metadata for dashboard overview.
// FLOW: AdminDashboardOverviewQueryController -> AdminDashboardOverviewQueryDto -> AdminDashboardOverviewService

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export const ADMIN_DASHBOARD_RANGE_VALUES = [
  'today',
  'this_week',
  'this_month',
  'thisMonth',
  'last3Months',
  'thisYear',
  'custom',
] as const;

export type AdminDashboardRangeParam = (typeof ADMIN_DASHBOARD_RANGE_VALUES)[number];

export class AdminDashboardOverviewQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_DASHBOARD_RANGE_VALUES })
  @IsOptional()
  @IsIn(ADMIN_DASHBOARD_RANGE_VALUES)
  range?: AdminDashboardRangeParam;

  @ApiPropertyOptional({ example: '2026-06-01' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-06-30' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ example: 'rag' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  format?: string;
}

export class AdminDashboardBranchSummaryQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_DASHBOARD_RANGE_VALUES })
  @IsOptional()
  @IsIn(ADMIN_DASHBOARD_RANGE_VALUES)
  range?: AdminDashboardRangeParam;

  @ApiPropertyOptional({ example: '2026-06-01' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-06-30' })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}
