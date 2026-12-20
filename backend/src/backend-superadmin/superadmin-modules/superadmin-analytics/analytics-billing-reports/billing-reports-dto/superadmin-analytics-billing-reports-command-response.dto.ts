// RESPONSIBILITY: OpenAPI-annotated command export response DTO for analytics-billing-reports (Rule 12, Rule 82A, Rule 116).
// FLOW: SuperadminAnalyticsBillingReportsCommandController -> SuperadminAnalyticsBillingReportsCommandResponseDto -> HTTP Response

import { ApiProperty } from '@nestjs/swagger';

import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_EXPORT_FORMATS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';
import { SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-dto/superadmin-analytics-billing-reports-billing-report-overview-response.dto.js';

import type { BillingExportFormat } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-types/superadmin-analytics-billing-reports.types.js';

/**
 * Response DTO for billing analytics report export command.
 * Intent: Wrap awaited report snapshot with export timestamp, format, and summary message.
 * Edge Cases: message reports truncation explicitly when totalCount exceeds exported items.
 * Side Effects: None.
 * AI Notes: Mirrors frontend billingReportExportResponseSchema 1:1 (Rule 82A).
 */
export class SuperadminAnalyticsBillingReportsCommandResponseDto {
  @ApiProperty({ format: 'date-time' })
  declare exportedAt: string;

  @ApiProperty({ enum: SUPERADMIN_ANALYTICS_BILLING_REPORTS_EXPORT_FORMATS, example: 'CSV' })
  declare format: BillingExportFormat;

  @ApiProperty({ example: 'Exported 12 billing records as CSV' })
  declare message: string;

  @ApiProperty({ type: SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto })
  declare report: SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto;
}
