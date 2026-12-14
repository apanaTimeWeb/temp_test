// RESPONSIBILITY: OpenAPI response DTO for superadmin usage report export command.
// FLOW: SuperadminAnalyticsUsageReportsCommandController.exportReport -> SuperadminAnalyticsUsageReportsCommandResponseDto

import { ApiProperty } from '@nestjs/swagger';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS,
  type SuperadminAnalyticsUsageReportsExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import { SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-usage-report-overview-response.dto.js';

/**
 * Export command response payload containing metadata and awaited usage metrics.
 */
export class SuperadminAnalyticsUsageReportsCommandResponseDto {
  @ApiProperty({
    description: 'ISO-8601 UTC timestamp when the export was generated.',
    example: '2026-12-13T10:00:00.000Z',
  })
  exportedAt!: string;

  @ApiProperty({
    description: 'Export format used for the report.',
    enum: SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS,
    example: 'CSV',
  })
  format!: SuperadminAnalyticsUsageReportsExportFormat;

  @ApiProperty({
    description: 'Human-readable export summary message.',
    example: 'Exported 10 usage records as CSV',
  })
  message?: string;

  @ApiProperty({
    description: 'Authoritative usage report snapshot.',
    type: SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto,
  })
  report!: SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto;
}
