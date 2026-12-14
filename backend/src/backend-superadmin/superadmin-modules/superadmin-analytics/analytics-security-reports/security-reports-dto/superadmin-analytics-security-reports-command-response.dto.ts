// RESPONSIBILITY: OpenAPI-annotated command export response DTO for analytics-security-reports (Rule 12, Rule 82A, Rule 116).
// FLOW: SuperadminAnalyticsSecurityReportsCommandController -> SuperadminAnalyticsSecurityReportsCommandResponseDto -> HTTP Response

import { ApiProperty } from '@nestjs/swagger';

import { SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-dto/superadmin-analytics-security-reports-security-report-overview-response.dto.js';

/**
 * Response DTO for security analytics report export command.
 * Intent: Wrap awaited report snapshot with export timestamp and format.
 * Edge Cases: None.
 * Side Effects: None.
 * AI Notes: Wrapped by ResponseInterceptor into ApiSuccess<T>.
 */
export class SuperadminAnalyticsSecurityReportsCommandResponseDto {
  @ApiProperty({ format: 'date-time' })
  declare exportedAt: string;

  @ApiProperty({ enum: ['CSV', 'JSON'], example: 'CSV' })
  declare format: 'CSV' | 'JSON';

  @ApiProperty({ type: SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto })
  declare report: SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto;
}
