// RESPONSIBILITY: Validated query DTO with Swagger metadata for dashboard reports.
// FLOW: AdminDashboardReportsQueryController -> AdminDashboardReportsQueryDto -> AdminDashboardReportsService

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsUUID } from 'class-validator';

import {
  ADMIN_DASHBOARD_REPORT_RANGES,
  ADMIN_DASHBOARD_REPORTS_FORMAT_VALUES,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-constants/admin-dashboard-reports.constants.js';

import type { AdminDashboardReportRange } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-domain/admin-dashboard-reports.domain.js';

export class AdminDashboardReportsQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_DASHBOARD_REPORT_RANGES })
  @IsOptional()
  @IsIn(ADMIN_DASHBOARD_REPORT_RANGES)
  range?: AdminDashboardReportRange;

  @ApiPropertyOptional({ enum: ADMIN_DASHBOARD_REPORTS_FORMAT_VALUES, example: 'rag' })
  @IsOptional()
  @IsIn(ADMIN_DASHBOARD_REPORTS_FORMAT_VALUES)
  format?: (typeof ADMIN_DASHBOARD_REPORTS_FORMAT_VALUES)[number];
}
