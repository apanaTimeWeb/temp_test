// RESPONSIBILITY: OpenAPI-annotated command export response DTO for analytics-security-reports (Rule 12, Rule 82A, Rule 116).
// FLOW: SuperadminAnalyticsSecurityReportsCommandController -> SuperadminAnalyticsSecurityReportsCommandResponseDto -> HTTP Response

import { ApiProperty } from '@nestjs/swagger';

import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import { SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-dto/superadmin-analytics-security-reports-security-report-overview-response.dto.js';

import type { SecurityAnalyticsExportFormat } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-types/superadmin-analytics-security-reports-types.js';

/**
 * Response DTO for security analytics report export command.
 * Intent: Wrap awaited report snapshot with export timestamp, format, and user-facing summary message.
 * Edge Cases: None.
 * Side Effects: None.
 * AI Notes: Wrapped by SuperadminResponseInterceptor into ApiSuccess<T>.
 */
export class SuperadminAnalyticsSecurityReportsCommandResponseDto {
  @ApiProperty({ format: 'date-time' })
  declare exportedAt: string;

  @ApiProperty({ enum: [...SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS], example: 'CSV' })
  declare format: SecurityAnalyticsExportFormat;

  @ApiProperty({ example: 'Exported 10 security events as CSV' })
  declare message: string;

  @ApiProperty({ type: SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto })
  declare report: SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto;
}
