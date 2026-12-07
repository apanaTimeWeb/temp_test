// RESPONSIBILITY: Validated query DTO for manager dashboard reports.
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { MANAGER_DASHBOARD_REPORT_RANGES } from '../reports-constants/manager-dashboard-reports.constants.ts';
import type { ManagerDashboardReportRange } from '../reports-domain/manager-dashboard-reports.domain.ts';

export class ManagerDashboardReportsQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID filter within the tenant.' })
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: MANAGER_DASHBOARD_REPORT_RANGES, default: 'This Month' })
  @IsOptional()
  @IsIn(MANAGER_DASHBOARD_REPORT_RANGES)
  range?: ManagerDashboardReportRange;
}
