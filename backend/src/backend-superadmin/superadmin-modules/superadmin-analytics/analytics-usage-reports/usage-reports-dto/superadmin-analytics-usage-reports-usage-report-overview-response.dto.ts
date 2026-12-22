// RESPONSIBILITY: OpenAPI response DTO for superadmin usage analytics overview metrics (Rule 12, Rule 82A, Rule 116).
// FLOW: SuperadminAnalyticsUsageReportsService -> SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto

import { ApiProperty } from '@nestjs/swagger';

import {
  UsageReportFilterOptionsDto,
  UsageReportsKpisDto,
  UsageReportTableRecordDto,
  UsageTrendPointDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-overview-nested.dto.js';

/**
 * Overview metrics returned for superadmin usage analytics reports (matches frontend Zod schema 1:1).
 */
export class SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto {
  @ApiProperty({ description: 'Total audit/API events recorded in the queried window (default last 30 days).', example: 137 })
  declare totalApiCalls30d: number;

  @ApiProperty({ description: 'Current PostgreSQL database size in GiB (rounded to 3 decimal places).', example: 0.022 })
  declare totalStorageUsedGb: number;

  @ApiProperty({ description: 'ISO-8601 UTC timestamp when the report was generated.', format: 'date-time' })
  declare generatedAt: string;

  @ApiProperty({ type: UsageReportsKpisDto })
  declare kpis: UsageReportsKpisDto;

  @ApiProperty({ type: [UsageTrendPointDto] })
  declare usageTrends: UsageTrendPointDto[];

  @ApiProperty({ type: [UsageReportTableRecordDto] })
  declare items: UsageReportTableRecordDto[];

  @ApiProperty({ example: 4 })
  declare totalCount: number;

  @ApiProperty({ example: 1 })
  declare page: number;

  @ApiProperty({ example: 10 })
  declare limit: number;

  @ApiProperty({ type: UsageReportFilterOptionsDto })
  declare filterOptions: UsageReportFilterOptionsDto;
}
