// RESPONSIBILITY: Framework-free domain rules/models for subscriptions-overview (read model).
// FLOW: SuperadminSubscriptionsOverviewResponseMapper | SuperadminSubscriptionsOverviewSubscriptionActionService | SuperadminSubscriptionsOverviewSubscriptionCreateService | SuperadminSubscriptionsOverviewSubscriptionMapper | +1 more -> superadmin-subscriptions-overview-read-model.domain.ts

import type {
  SubscriptionBillingCycle,
  SubscriptionDisplayCycle,
  SubscriptionDisplayStatus,
  SubscriptionLifecycleStatus,
  SuperadminSubscriptionsKpiSummary,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

export function toDisplaySubscriptionStatus(status: SubscriptionLifecycleStatus): SubscriptionDisplayStatus {
  switch (status) {
    case 'TRIAL':
      return 'Trial';
    case 'PAST_DUE':
      return 'Past Due';
    case 'GRACE_PERIOD':
      return 'Grace Period';
    case 'SUSPENDED':
      return 'Suspended';
    case 'CANCELLED':
      return 'Cancelled';
    case 'EXPIRED':
      return 'Expired';
    case 'ACTIVE':
    case 'DRAFT':
    default:
      return 'Active';
  }
}

export function toLifecycleSubscriptionStatus(status: SubscriptionDisplayStatus | SubscriptionLifecycleStatus): SubscriptionLifecycleStatus {
  switch (status) {
    case 'Trial':
    case 'TRIAL':
      return 'TRIAL';
    case 'Past Due':
    case 'PAST_DUE':
      return 'PAST_DUE';
    case 'Grace Period':
    case 'GRACE_PERIOD':
      return 'GRACE_PERIOD';
    case 'Suspended':
    case 'SUSPENDED':
      return 'SUSPENDED';
    case 'Cancelled':
    case 'CANCELLED':
      return 'CANCELLED';
    case 'Expired':
    case 'EXPIRED':
      return 'EXPIRED';
    case 'DRAFT':
      return 'DRAFT';
    case 'Active':
    case 'ACTIVE':
    default:
      return 'ACTIVE';
  }
}

export function getCycleMonths(cycle: SubscriptionBillingCycle | string): number {
  const upper = String(cycle ?? '').trim().toUpperCase();
  if (upper === 'YEARLY') return 12;
  if (upper === 'HALF_YEARLY') return 6;
  if (upper === 'QUARTERLY') return 3;
  return 1;
}

export function majorToMinorBigInt(amount: number): bigint {
  if (!Number.isFinite(amount) || amount <= 0) return 0n;
  const fixed = amount.toFixed(6);
  const [intPart = '0', fracPart = '000000'] = fixed.split('.');
  return (BigInt(`${intPart}${fracPart}`) + 5000n) / 10000n;
}

export function minorToMajor(minor: bigint): number {
  return Number(minor) / 100;
}

export function toDisplayBillingCycle(cycle: SubscriptionBillingCycle): SubscriptionDisplayCycle {
  if (cycle === 'YEARLY') return 'Yearly';
  if (cycle === 'HALF_YEARLY') return 'Half-Yearly';
  if (cycle === 'QUARTERLY') return 'Quarterly';
  return 'Monthly';
}

export function toStorageBillingCycle(cycle: SubscriptionDisplayCycle | SubscriptionBillingCycle): SubscriptionBillingCycle {
  if (cycle === 'Yearly' || cycle === 'YEARLY') return 'YEARLY';
  if (cycle === 'Half-Yearly' || cycle === 'HALF_YEARLY') return 'HALF_YEARLY';
  if (cycle === 'Quarterly' || cycle === 'QUARTERLY') return 'QUARTERLY';
  return 'MONTHLY';
}

export function computeSubscriptionsKpiSummary(
  records: readonly SuperadminSubscriptionViewRecord[],
): SuperadminSubscriptionsKpiSummary {
  const nowMs = Date.now();
  let activeCount = 0;
  let trialCount = 0;
  let pastDueCount = 0;
  let gracePeriodCount = 0;
  let suspendedCount = 0;
  let cancelledOrExpiredCount = 0;
  let totalMrrMinor = 0n;
  let autoRenewalEnabledCount = 0;
  let discountSum = 0;
  let discountCount = 0;

  for (const item of records) {
    if (item.status === 'ACTIVE' || item.status === 'DRAFT') activeCount += 1;
    else if (item.status === 'TRIAL') trialCount += 1;
    else if (item.status === 'PAST_DUE') pastDueCount += 1;
    else if (item.status === 'GRACE_PERIOD') gracePeriodCount += 1;
    else if (item.status === 'SUSPENDED') suspendedCount += 1;
    else if (item.status === 'CANCELLED' || item.status === 'EXPIRED') cancelledOrExpiredCount += 1;

    const startsMs = item.startsAt ? Date.parse(item.startsAt) : NaN;
    const isFuture = Number.isFinite(startsMs) && startsMs > nowMs;
    const currencyCode = (item.currency ?? 'INR').trim().toUpperCase();
    if (item.status !== 'CANCELLED' && item.status !== 'EXPIRED' && !isFuture && currencyCode === 'INR') {
      totalMrrMinor += majorToMinorBigInt(Number.isFinite(item.mrr) ? item.mrr : 0);
    }
    if (item.autoRenewal) {
      autoRenewalEnabledCount += 1;
    }
    if (typeof item.discountPercent === 'number' && Number.isFinite(item.discountPercent)) {
      discountSum += item.discountPercent;
      discountCount += 1;
    }
  }

  return Object.freeze({
    totalSubscriptions: records.length,
    activeCount,
    trialCount,
    pastDueCount,
    gracePeriodCount,
    suspendedCount,
    cancelledOrExpiredCount,
    totalMrr: minorToMajor(totalMrrMinor),
    totalArr: minorToMajor(totalMrrMinor * 12n),
    autoRenewalEnabledCount,
    averageDiscountPercent: discountCount > 0 ? Math.round((discountSum / discountCount) * 100) / 100 : 0,
  });
}
