// RESPONSIBILITY: Validated query DTO for manager dashboard reports.
// FLOW: ManagerDashboardReportsQueryController -> ManagerDashboardReportsQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, Matches } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { MANAGER_DASHBOARD_REPORT_RANGES } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-constants/manager-dashboard-reports.constants.js';

import type { ManagerDashboardReportRange } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-domain/manager-dashboard-reports.domain.js';

export class ManagerDashboardReportsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID filter within the tenant.' })
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: MANAGER_DASHBOARD_REPORT_RANGES, default: 'This Month' })
  @IsOptional()
  @IsIn(MANAGER_DASHBOARD_REPORT_RANGES)
  range?: ManagerDashboardReportRange;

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

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
