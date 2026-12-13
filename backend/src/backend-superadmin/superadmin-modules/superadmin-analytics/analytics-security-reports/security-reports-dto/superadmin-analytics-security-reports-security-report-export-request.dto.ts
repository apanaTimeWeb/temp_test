// RESPONSIBILITY: Validated export request DTO for analytics-security-reports (Rule 3, Rule 37, Rule 98).
// FLOW: HTTP POST Body -> SuperadminValidationPipe -> SuperadminAnalyticsSecurityReportsSecurityReportExportRequestDto -> CommandController

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsISO8601, IsOptional } from 'class-validator';

import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';

/**
 * Request DTO for exporting security analytics reports.
 * Intent: Validate export format and optional date filters.
 * Edge Cases: Defaults exportFormat to CSV when omitted.
 * Side Effects: None.
 * AI Notes: Local WET DTO for analytics-security-reports.
 */
export class SuperadminAnalyticsSecurityReportsSecurityReportExportRequestDto {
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
    enum: SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS,
    default: 'CSV',
  })
  @IsOptional()
  @IsIn(SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS)
  exportFormat?: (typeof SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS)[number] = 'CSV';
}
