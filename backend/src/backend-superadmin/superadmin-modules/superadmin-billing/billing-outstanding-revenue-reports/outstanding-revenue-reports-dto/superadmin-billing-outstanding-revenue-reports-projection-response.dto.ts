// RESPONSIBILITY: Request/response contract for billing-outstanding-revenue-reports (projection response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: SuperadminBillingOutstandingRevenueReportsQueryService | SuperadminBillingOutstandingRevenueReportsResponseMapper -> SuperadminBillingOutstandingRevenueReportsProjectionResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type {
  OutstandingRevenueKpiSummary,
  OutstandingRevenueProjection,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

export class SuperadminBillingOutstandingRevenueReportsProjectionResponseDto {
  @ApiProperty()
  declare projection: OutstandingRevenueProjection;
  @ApiProperty({ required: false })
  declare kpis?: OutstandingRevenueKpiSummary;
  @ApiProperty()
  declare generatedAt: string;
}
