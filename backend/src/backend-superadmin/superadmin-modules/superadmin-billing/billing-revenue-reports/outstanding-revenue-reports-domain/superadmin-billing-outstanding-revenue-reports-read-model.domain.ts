// RESPONSIBILITY: Framework-free domain rules for billing-outstanding-revenue-reports using exact integer paise (BigInt) arithmetic (Rule 7, Rule 25).
// FLOW: ResponseMapper / QueryService -> superadmin-billing-outstanding-revenue-reports-read-model.domain.ts

import type {
  OutstandingRevenueBucketRecord,
  OutstandingRevenueProjection,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

export function toMinorPaise(amount: number): bigint {
  if (!Number.isFinite(amount)) return 0n;
  return BigInt(Math.round(amount * 100));
}

export function fromMinorPaise(minor: bigint): number {
  return Number(minor) / 100;
}

export function addAmountsExact(left: number, right: number): number {
  return fromMinorPaise(toMinorPaise(left) + toMinorPaise(right));
}

export function computeOutstandingRevenueProjection(
  items: readonly OutstandingRevenueBucketRecord[],
): OutstandingRevenueProjection {
  let totalMinor = 0n;
  let bucket0To7Minor = 0n;
  let bucket8To30Minor = 0n;
  let bucket31To60Minor = 0n;
  let bucket60PlusMinor = 0n;

  for (const item of items) {
    const amountMinor = toMinorPaise(item.outstandingAmount);
    totalMinor += amountMinor;
    if (item.agingBucket === '0-7d') bucket0To7Minor += amountMinor;
    else if (item.agingBucket === '8-30d') bucket8To30Minor += amountMinor;
    else if (item.agingBucket === '31-60d') bucket31To60Minor += amountMinor;
    else bucket60PlusMinor += amountMinor;
  }

  return Object.freeze({
    totalOutstandingAmount: fromMinorPaise(totalMinor),
    overdueAccountsCount: items.length,
    bucket0To7Days: fromMinorPaise(bucket0To7Minor),
    bucket8To30Days: fromMinorPaise(bucket8To30Minor),
    bucket31To60Days: fromMinorPaise(bucket31To60Minor),
    bucket60PlusDays: fromMinorPaise(bucket60PlusMinor),
    items,
  });
}
