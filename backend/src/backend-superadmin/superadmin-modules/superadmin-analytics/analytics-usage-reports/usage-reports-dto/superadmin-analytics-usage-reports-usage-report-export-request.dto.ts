// RESPONSIBILITY: Export command request DTO for analytics-usage-reports.
// FLOW: HTTP POST /export -> SuperadminValidationPipe -> SuperadminAnalyticsUsageReportsUsageReportExportRequestDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsISO8601, IsOptional } from 'class-validator';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS,
  type SuperadminAnalyticsUsageReportsExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';

/**
 * Request body DTO for exporting superadmin usage analytics reports.
 */
export class SuperadminAnalyticsUsageReportsUsageReportExportRequestDto {
  @ApiPropertyOptional({
    description: 'Inclusive ISO-8601 UTC start date filter.',
    example: '2026-11-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'Inclusive ISO-8601 UTC end date filter.',
    example: '2026-12-01T23:59:59.999Z',
  })
  @IsOptional()
  @IsISO8601()
  endDate?: string;

  @ApiPropertyOptional({
    description: 'Export output format.',
    enum: SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS,
    default: 'CSV',
    example: 'CSV',
  })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS)
  exportFormat?: SuperadminAnalyticsUsageReportsExportFormat;
}
