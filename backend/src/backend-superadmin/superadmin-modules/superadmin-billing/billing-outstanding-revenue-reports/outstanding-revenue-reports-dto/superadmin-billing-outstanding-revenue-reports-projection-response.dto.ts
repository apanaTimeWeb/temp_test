import type { OutstandingRevenueProjection } from '../outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.ts';

export class SuperadminBillingOutstandingRevenueReportsProjectionResponseDto {
  declare projection: OutstandingRevenueProjection;
  declare generatedAt: string;
}
