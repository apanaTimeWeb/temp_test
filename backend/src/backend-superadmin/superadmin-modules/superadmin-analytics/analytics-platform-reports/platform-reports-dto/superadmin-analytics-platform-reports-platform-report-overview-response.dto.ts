// RESPONSIBILITY: OpenAPI-annotated overview response DTO for analytics-platform-reports (Rule 12, Rule 82A, Rule 116).
// FLOW: SuperadminAnalyticsPlatformReportsService -> SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto -> HTTP Response

import { ApiProperty } from '@nestjs/swagger';

/**
 * Response DTO for platform lifecycle analytics overview.
 * Intent: Expose active library count, retention percentage, churn percentage, and generation timestamp.
 * Edge Cases: None.
 * Side Effects: None.
 * AI Notes: Wrapped by ResponseInterceptor into ApiSuccess<T>.
 */
export class SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto {
  @ApiProperty({ example: 42 })
  declare activeLibraries: number;

  @ApiProperty({ example: 95.5 })
  declare netRetentionPercent: number;

  @ApiProperty({ example: 4.5 })
  declare churnRatePercent: number;

  @ApiProperty({ format: 'date-time' })
  declare generatedAt: string;
}
