// RESPONSIBILITY: Validated query DTOs with Swagger metadata for dashboard overview endpoints.
// FLOW: AdminDashboardOverviewQueryController -> DTO -> AdminDashboardOverviewService

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsUUID, Matches } from 'class-validator';

import {
  ADMIN_DASHBOARD_FORMAT_VALUES,
  ADMIN_DASHBOARD_ISO_DATE_REGEX,
  ADMIN_DASHBOARD_RANGE_VALUES,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants.js';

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
  @Matches(ADMIN_DASHBOARD_ISO_DATE_REGEX, { message: 'startDate must be YYYY-MM-DD' })
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-06-30' })
  @IsOptional()
  @Matches(ADMIN_DASHBOARD_ISO_DATE_REGEX, { message: 'endDate must be YYYY-MM-DD' })
  endDate?: string;

  @ApiPropertyOptional({ enum: ADMIN_DASHBOARD_FORMAT_VALUES, example: 'rag' })
  @IsOptional()
  @IsIn(ADMIN_DASHBOARD_FORMAT_VALUES)
  format?: (typeof ADMIN_DASHBOARD_FORMAT_VALUES)[number];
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
  @Matches(ADMIN_DASHBOARD_ISO_DATE_REGEX, { message: 'startDate must be YYYY-MM-DD' })
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-06-30' })
  @IsOptional()
  @Matches(ADMIN_DASHBOARD_ISO_DATE_REGEX, { message: 'endDate must be YYYY-MM-DD' })
  endDate?: string;

  @ApiPropertyOptional({ enum: ADMIN_DASHBOARD_FORMAT_VALUES, example: 'rag' })
  @IsOptional()
  @IsIn(ADMIN_DASHBOARD_FORMAT_VALUES)
  format?: (typeof ADMIN_DASHBOARD_FORMAT_VALUES)[number];
}
