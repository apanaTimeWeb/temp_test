import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';

const STATUS_LABEL_MAP: Record<string, string> = {
  ACTIVE: 'Active',
  TRIAL: 'Trial',
  PAST_DUE: 'Past Due',
  GRACE_PERIOD: 'Grace Period',
  SUSPENDED: 'Suspended',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
};

export function buildSubscriptionActionPayload(updated: SuperadminSubscriptionRecord): Record<string, unknown> {
  const rawStatus = String(updated.status ?? 'Active');
  const normalizedStatus = STATUS_LABEL_MAP[rawStatus.toUpperCase()] ?? rawStatus;
  const rawCycle = String(updated.cycle ?? 'Monthly');
  const normalizedCycle = rawCycle.toLowerCase() === 'yearly' ? 'Yearly' : 'Monthly';
  return {
    subscriptionId: updated.id,
    plan: updated.plan || 'Starter',
    cycle: normalizedCycle,
    mrr: Math.max(0, Number(updated.mrr) || 0),
    status: normalizedStatus,
    gracePeriodDays: Math.min(60, Math.max(0, Math.round(Number(updated.gracePeriodDays) || 0))),
    autoRenewal: Boolean(updated.autoRenewal),
    ...(typeof updated.discountPercent === 'number'
      ? { discountPercent: Math.min(100, Math.max(0, updated.discountPercent)) }
      : {}),
  };
}

export function buildSubscriptionCreatePayload(newSub: SuperadminSubscriptionRecord): Record<string, unknown> {
  const rawCoupon = typeof newSub.couponCode === 'string' ? newSub.couponCode.trim().toUpperCase() : '';
  return {
    tenant: newSub.tenant,
    email: newSub.email || '',
    plan: newSub.plan,
    cycle: newSub.cycle === 'Yearly' ? 'Yearly' : 'Monthly',
    customPrice: Math.max(0, Number(newSub.customPrice ?? newSub.mrr) || 0),
    branchesCount: Math.max(1, Number(newSub.branchesCount) || 1),
    isTrial: newSub.status === 'Trial',
    ...(rawCoupon ? { couponCode: rawCoupon } : {}),
  };
}
