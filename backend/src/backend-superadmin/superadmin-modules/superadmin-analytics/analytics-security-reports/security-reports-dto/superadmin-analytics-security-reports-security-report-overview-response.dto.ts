// RESPONSIBILITY: OpenAPI-annotated overview response DTO for analytics-security-reports (Rule 12, Rule 82A, Rule 116).
// FLOW: SuperadminAnalyticsSecurityReportsService -> SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto -> HTTP Response

import { ApiProperty } from '@nestjs/swagger';

/**
 * Response DTO for platform security posture analytics overview.
 * Intent: Expose 24h failed login attempts, MFA adoption percentage, and generation timestamp.
 * Edge Cases: None.
 * Side Effects: None.
 * AI Notes: Wrapped by ResponseInterceptor into ApiSuccess<T>.
 */
export class SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto {
  @ApiProperty({ example: 14 })
  declare blockedAttempts24h: number;

  @ApiProperty({ example: 75.0 })
  declare mfaAdoptionPercent: number;

  @ApiProperty({ format: 'date-time' })
  declare generatedAt: string;
}
