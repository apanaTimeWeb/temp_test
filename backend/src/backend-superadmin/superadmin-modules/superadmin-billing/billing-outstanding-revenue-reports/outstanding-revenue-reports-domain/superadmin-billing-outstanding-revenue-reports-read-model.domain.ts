// RESPONSIBILITY: Framework-free domain rules/models for billing-outstanding-revenue-reports (read model).
// FLOW: SuperadminBillingOutstandingRevenueReportsResponseMapper -> superadmin-billing-outstanding-revenue-reports-read-model.domain.ts

import type {
  OutstandingRevenueBucketRecord,
  OutstandingRevenueProjection,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

export function computeOutstandingRevenueProjection(
  items: readonly OutstandingRevenueBucketRecord[],
): OutstandingRevenueProjection {
  let totalOutstandingAmount = 0;
  let bucket0To7Days = 0;
  let bucket8To30Days = 0;
  let bucket31To60Days = 0;
  let bucket60PlusDays = 0;

  for (const item of items) {
    totalOutstandingAmount += item.outstandingAmount;
    if (item.agingBucket === '0-7d') bucket0To7Days += item.outstandingAmount;
    else if (item.agingBucket === '8-30d') bucket8To30Days += item.outstandingAmount;
    else if (item.agingBucket === '31-60d') bucket31To60Days += item.outstandingAmount;
    else bucket60PlusDays += item.outstandingAmount;
  }

  return Object.freeze({
    totalOutstandingAmount: Math.round(totalOutstandingAmount * 100) / 100,
    overdueAccountsCount: items.length,
    bucket0To7Days: Math.round(bucket0To7Days * 100) / 100,
    bucket8To30Days: Math.round(bucket8To30Days * 100) / 100,
    bucket31To60Days: Math.round(bucket31To60Days * 100) / 100,
    bucket60PlusDays: Math.round(bucket60PlusDays * 100) / 100,
    items,
  });
}
