// RESPONSIBILITY: Type definitions for billing-outstanding-revenue-reports.
// FLOW: SuperadminBillingOutstandingRevenueReportsProjectionResponseDto | SuperadminBillingOutstandingRevenueReportsReadRepository | SuperadminBillingOutstandingRevenueReportsResponseMapper | core-contracts.stub.ts | +1 more -> superadmin-billing-outstanding-revenue-reports-types.ts

export interface OutstandingRevenueBucketRecord {
  readonly libraryId: string;
  readonly tenant: string;
  readonly invoiceId: string;
  readonly dueDate: string;
  readonly daysOverdue: number;
  readonly agingBucket: '0-7d' | '8-30d' | '31-60d' | '60+d';
  readonly outstandingAmount: number;
  readonly status: 'Overdue' | 'Partially Paid' | 'Failed';
  readonly contact?: string;
  readonly phone?: string;
}

export interface OutstandingRevenueKpiSummary {
  readonly monthlyCollectionsInr: number;
  readonly annualRevenueInr: number;
  readonly annualGstInr: number;
  readonly overdue0To30Inr: number;
  readonly overdue0To30Count: number;
  readonly overdue31PlusInr: number;
  readonly overdue31PlusCount: number;
}

export interface OutstandingRevenueProjection {
  readonly totalOutstandingAmount: number;
  readonly overdueAccountsCount: number;
  readonly bucket0To7Days: number;
  readonly bucket8To30Days: number;
  readonly bucket31To60Days: number;
  readonly bucket60PlusDays: number;
  readonly items: readonly OutstandingRevenueBucketRecord[];
}
