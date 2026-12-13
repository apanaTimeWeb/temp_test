// RESPONSIBILITY: Validated export request DTO for analytics-platform-reports (Rule 3, Rule 37, Rule 98).
// FLOW: HTTP POST Body -> SuperadminValidationPipe -> SuperadminAnalyticsPlatformReportsPlatformReportExportRequestDto -> CommandController

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsISO8601, IsOptional, IsUUID } from 'class-validator';

import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EXPORT_FORMATS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';

/**
 * Request DTO for exporting platform analytics reports.
 * Intent: Validate export format and optional tenant/date filters.
 * Edge Cases: Defaults exportFormat to CSV when omitted.
 * Side Effects: None.
 * AI Notes: Local WET DTO for analytics-platform-reports.
 */
export class SuperadminAnalyticsPlatformReportsPlatformReportExportRequestDto {
  @ApiPropertyOptional({ description: 'Optional UUIDv4 library tenant filter', format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  libraryId?: string;

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 start timestamp filter', format: 'date-time' })
  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Inclusive ISO-8601 end timestamp filter', format: 'date-time' })
  @IsOptional()
  @IsISO8601()
  endDate?: string;

  @ApiPropertyOptional({
    description: 'Export output format',
    enum: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EXPORT_FORMATS,
    default: 'CSV',
  })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EXPORT_FORMATS)
  exportFormat?: (typeof SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EXPORT_FORMATS)[number] = 'CSV';
}
