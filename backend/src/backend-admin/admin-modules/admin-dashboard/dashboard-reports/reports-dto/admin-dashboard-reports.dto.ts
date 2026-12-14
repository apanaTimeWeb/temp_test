// RESPONSIBILITY: Validated query DTO with Swagger metadata for dashboard reports.
// FLOW: AdminDashboardReportsQueryController -> AdminDashboardReportsQueryDto -> AdminDashboardReportsService

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { ADMIN_DASHBOARD_REPORT_RANGES } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-constants/admin-dashboard-reports.constants.js';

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

  @ApiPropertyOptional({ example: 'rag' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  format?: string;
}
