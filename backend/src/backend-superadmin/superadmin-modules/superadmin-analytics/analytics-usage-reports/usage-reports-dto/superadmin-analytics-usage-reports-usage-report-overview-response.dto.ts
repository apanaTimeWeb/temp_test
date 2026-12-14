// RESPONSIBILITY: OpenAPI response DTO for superadmin usage analytics overview metrics.
// FLOW: SuperadminAnalyticsUsageReportsService -> SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Overview metrics returned for superadmin usage analytics reports.
 */
export class SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto {
  @ApiProperty({
    description: 'Total audit/API events recorded in the queried window (default last 30 days).',
    example: 14250,
  })
  totalApiCalls30d!: number;

  @ApiProperty({
    description: 'Current PostgreSQL database size in gigabytes (rounded to 3 decimal places).',
    example: 1.425,
  })
  totalStorageUsedGb!: number;

  @ApiProperty({
    description: 'ISO-8601 UTC timestamp when the report was generated.',
    example: '2026-12-13T10:00:00.000Z',
  })
  generatedAt!: string;

  @ApiPropertyOptional({ description: 'Frontend UI KPI summary object.' })
  kpis?: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'Time-series usage trends for charts.' })
  usageTrends?: Array<Record<string, unknown>>;

  @ApiPropertyOptional({ description: 'Paginated library usage rows.' })
  items?: Array<Record<string, unknown>>;

  @ApiPropertyOptional({ description: 'Total matching records before pagination.' })
  totalCount?: number;

  @ApiPropertyOptional({ description: 'Current 1-based page.' })
  page?: number;

  @ApiPropertyOptional({ description: 'Page size.' })
  limit?: number;

  @ApiPropertyOptional({ description: 'Available filter dropdown options.' })
  filterOptions?: Record<string, unknown>;
}
