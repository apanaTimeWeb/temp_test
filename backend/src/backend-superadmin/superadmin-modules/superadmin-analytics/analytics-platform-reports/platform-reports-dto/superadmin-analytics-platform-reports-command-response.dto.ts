// RESPONSIBILITY: OpenAPI-annotated command export response DTO for analytics-platform-reports (Rule 12, Rule 82A, Rule 116).
// FLOW: SuperadminAnalyticsPlatformReportsCommandController -> SuperadminAnalyticsPlatformReportsCommandResponseDto -> HTTP Response

import { ApiProperty } from '@nestjs/swagger';

import { SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-dto/superadmin-analytics-platform-reports-platform-report-overview-response.dto.js';

/**
 * Response DTO for platform analytics report export command.
 * Intent: Wrap awaited report snapshot with export timestamp and format.
 * Edge Cases: None.
 * Side Effects: None.
 * AI Notes: Wrapped by ResponseInterceptor into ApiSuccess<T>.
 */
export class SuperadminAnalyticsPlatformReportsCommandResponseDto {
  @ApiProperty({ format: 'date-time' })
  declare exportedAt: string;

  @ApiProperty({ enum: ['CSV', 'JSON'], example: 'CSV' })
  declare format: 'CSV' | 'JSON';

  @ApiProperty({ type: SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto })
  declare report: SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto;
}
