// RESPONSIBILITY: OpenAPI response DTO for superadmin usage report export command (Rule 12, Rule 82A, Rule 116).
// FLOW: SuperadminAnalyticsUsageReportsCommandController.exportReport -> SuperadminAnalyticsUsageReportsCommandResponseDto

import { ApiProperty } from '@nestjs/swagger';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS,
  type SuperadminAnalyticsUsageReportsExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import { SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-usage-report-overview-response.dto.js';

/**
 * Export command response payload containing metadata, summary message, and awaited usage metrics.
 */
export class SuperadminAnalyticsUsageReportsCommandResponseDto {
  @ApiProperty({ description: 'ISO-8601 UTC timestamp when the export was generated.', format: 'date-time' })
  declare exportedAt: string;

  @ApiProperty({ description: 'Canonical export format.', enum: [...SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS], example: 'CSV' })
  declare format: SuperadminAnalyticsUsageReportsExportFormat;

  @ApiProperty({ description: 'Human-readable export summary message.', example: 'Exported 4 usage records as CSV' })
  declare message: string;

  @ApiProperty({ description: 'Authoritative usage report snapshot.', type: SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto })
  declare report: SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto;
}
