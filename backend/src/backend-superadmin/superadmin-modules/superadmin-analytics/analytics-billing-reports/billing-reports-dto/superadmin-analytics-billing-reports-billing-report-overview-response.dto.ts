// RESPONSIBILITY: OpenAPI-annotated overview response DTO for analytics-billing-reports (Rule 12, Rule 82A, Rule 109, Rule 116).
// FLOW: SuperadminAnalyticsBillingReportsService -> SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto -> HTTP Response

import { ApiProperty } from '@nestjs/swagger';

/**
 * Response DTO for platform billing analytics overview.
 * Intent: Expose minor-unit and INR billing metrics alongside ISO-4217 currency code.
 * Edge Cases: Minor-unit totals are serialized as BIGINT-safe strings.
 * Side Effects: None.
 * AI Notes: Preserves mrrInr, arrInr, collectionEfficiencyPercent, and generatedAt for existing consumers.
 */
export class SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto {
  @ApiProperty({ example: 5900 })
  declare mrrInr: number;

  @ApiProperty({ example: 70800 })
  declare arrInr: number;

  @ApiProperty({ example: '590000', description: 'Paid minor units (BIGINT string)' })
  declare paidMinor: string;

  @ApiProperty({ example: '1000000', description: 'Total minor units (BIGINT string)' })
  declare totalMinor: string;

  @ApiProperty({ example: 'INR', minLength: 3, maxLength: 3 })
  declare currency: string;

  @ApiProperty({ example: 59.0 })
  declare collectionEfficiencyPercent: number;

  @ApiProperty({ format: 'date-time' })
  declare generatedAt: string;
}
