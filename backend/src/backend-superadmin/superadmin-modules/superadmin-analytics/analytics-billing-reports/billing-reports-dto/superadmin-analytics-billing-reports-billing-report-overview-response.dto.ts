// RESPONSIBILITY: OpenAPI-annotated overview response DTO for analytics-billing-reports (Rule 12, Rule 82A, Rule 109, Rule 116).
// FLOW: SuperadminAnalyticsBillingReportsService -> SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto -> HTTP Response

import { ApiProperty } from '@nestjs/swagger';

import {
  BillingReportFilterOptionsResponseDto,
  BillingReportKpisResponseDto,
  BillingReportTableRecordResponseDto,
  BillingReportTrendPointResponseDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-dto/superadmin-analytics-billing-reports-overview-nested.dto.js';

/**
 * Response DTO for platform billing analytics overview.
 * Intent: Expose complete frontend UI contract (kpis, revenueTrend, items, totalCount, filterOptions) plus BIGINT-safe minor-unit totals.
 * Edge Cases: Minor-unit totals paidMinor/totalMinor are serialized as strings alongside ISO-4217 currency code.
 * Side Effects: None.
 * AI Notes: Mirrors frontend billingReportsOverviewSchema 1:1 (Rule 82A).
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

  @ApiProperty({ type: BillingReportKpisResponseDto })
  declare kpis: BillingReportKpisResponseDto;

  @ApiProperty({ type: [BillingReportTrendPointResponseDto] })
  declare revenueTrend: BillingReportTrendPointResponseDto[];

  @ApiProperty({ type: [BillingReportTableRecordResponseDto] })
  declare items: BillingReportTableRecordResponseDto[];

  @ApiProperty({ example: 25 })
  declare totalCount: number;

  @ApiProperty({ example: 1, required: false })
  declare page?: number;

  @ApiProperty({ example: 10, required: false })
  declare limit?: number;

  @ApiProperty({ example: 3, required: false })
  declare totalPages?: number;

  @ApiProperty({ example: true, required: false })
  declare hasNextPage?: boolean;

  @ApiProperty({ example: false, required: false })
  declare hasPrevPage?: boolean;

  @ApiProperty({ type: BillingReportFilterOptionsResponseDto })
  declare filterOptions: BillingReportFilterOptionsResponseDto;
}
