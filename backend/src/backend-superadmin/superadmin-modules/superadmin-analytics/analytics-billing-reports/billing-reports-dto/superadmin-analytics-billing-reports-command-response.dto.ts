// RESPONSIBILITY: OpenAPI-annotated command export response DTO for analytics-billing-reports (Rule 12, Rule 82A, Rule 116).
// FLOW: SuperadminAnalyticsBillingReportsCommandController -> SuperadminAnalyticsBillingReportsCommandResponseDto -> HTTP Response

import { ApiProperty } from '@nestjs/swagger';

import { SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-dto/superadmin-analytics-billing-reports-billing-report-overview-response.dto.js';

/**
 * Response DTO for billing analytics report export command.
 * Intent: Wrap awaited report snapshot with export timestamp and format.
 * Edge Cases: None.
 * Side Effects: None.
 * AI Notes: Wrapped by ResponseInterceptor into ApiSuccess<T>.
 */
export class SuperadminAnalyticsBillingReportsCommandResponseDto {
  @ApiProperty({ format: 'date-time' })
  declare exportedAt: string;

  @ApiProperty({ enum: ['CSV', 'JSON'], example: 'CSV' })
  declare format: 'CSV' | 'JSON';

  @ApiProperty({ type: SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto })
  declare report: SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto;
}
