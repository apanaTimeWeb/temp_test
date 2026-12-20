// RESPONSIBILITY: Deterministic offline seed dataset for analytics-billing-reports standalone harness (Gate 8, Rule 0G-B).
// FLOW: analytics-billing-reports.harness.ts -> analytics-billing-reports.seed.ts

export interface BillingReportsSeedDataset {
  readonly actorId: string;
  readonly libraryId: string;
  readonly invoiceId: string;
  readonly paidMinor: string;
  readonly totalMinor: string;
}

export const ANALYTICS_BILLING_REPORTS_SEED_DATA: BillingReportsSeedDataset = {
  actorId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  libraryId: '11111111-1111-4111-8111-111111111111',
  invoiceId: '22222222-2222-4222-8222-222222222222',
  paidMinor: '590000',
  totalMinor: '1180000',
};
