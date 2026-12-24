// RESPONSIBILITY: Normalize UI subscription records into strict backend DTO request payloads.
// FLOW: Hooks -> SuperadminSubscriptionsOverviewPayloads -> API client -> strict NestJS Zod DTOs.
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/superadmin_subscriptions_overview.schema';

const STATUS_LABEL_MAP: Readonly<Record<string, string>> = {
  ACTIVE: 'Active',
  PAID: 'Active',
  TRIAL: 'Trial',
  PAST_DUE: 'Past Due',
  OVERDUE: 'Past Due',
  DUE_SOON: 'Grace Period',
  'DUE SOON': 'Grace Period',
  GRACE_PERIOD: 'Grace Period',
  SUSPENDED: 'Suspended',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
};

function normalizeCycleLabel(raw: unknown): 'Monthly' | 'Half-Yearly' | 'Yearly' {
  const s = String(raw ?? '').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (s === 'YEARLY') return 'Yearly';
  if (s === 'HALF_YEARLY') return 'Half-Yearly';
  return 'Monthly';
}

export function buildSubscriptionActionPayload(
  updated: SuperadminSubscriptionRecord,
  reason?: string,
): Record<string, unknown> {
  const rawStatus = String(updated.status ?? '');
  const normalizedStatus = STATUS_LABEL_MAP[rawStatus.toUpperCase()] ?? rawStatus;
  const normalizedCycle = normalizeCycleLabel(updated.cycle);
  const trimmedReason = reason?.trim().slice(0, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_REASON_LENGTH);
  return {
    subscriptionId: updated.id,
    plan: String(updated.plan ?? '').trim(),
    cycle: normalizedCycle,
    mrr: Math.max(0, Number(updated.mrr) || 0),
    status: normalizedStatus,
    gracePeriodDays: Math.min(
      SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_GRACE_PERIOD_DAYS,
      Math.max(0, Math.round(Number(updated.gracePeriodDays) || 0)),
    ),
    autoRenewal: Boolean(updated.autoRenewal),
    ...(typeof updated.renewalDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(updated.renewalDate.trim())
      ? { renewalDate: updated.renewalDate.trim() }
      : {}),
    ...(typeof updated.discountPercent === 'number'
      ? {
          discountPercent: Math.min(
            SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_DISCOUNT_PERCENT,
            Math.max(0, updated.discountPercent),
          ),
        }
      : {}),
    ...(trimmedReason ? { reason: trimmedReason } : {}),
  };
}

export function buildSubscriptionCreatePayload(newSub: SuperadminSubscriptionRecord): Record<string, unknown> {
  const rawCoupon = typeof newSub.couponCode === 'string' ? newSub.couponCode.trim().toUpperCase() : '';
  return {
    tenant: newSub.tenant.trim(),
    email: String(newSub.email ?? '').trim(),
    plan: String(newSub.plan ?? '').trim(),
    cycle: normalizeCycleLabel(newSub.cycle),
    customPrice: Math.max(0, Number(newSub.customPrice ?? newSub.mrr) || 0),
    branchesCount: Math.min(
      SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_BRANCHES_COUNT,
      Math.max(1, Math.round(Number(newSub.branchesCount) || 1)),
    ),
    isTrial: newSub.status === 'Trial',
    ...(rawCoupon ? { couponCode: rawCoupon } : {}),
    ...(typeof newSub.libraryId === 'string' && newSub.libraryId.trim() ? { libraryId: newSub.libraryId.trim() } : {}),
    ...(typeof newSub.planId === 'string' && newSub.planId.trim() ? { planId: newSub.planId.trim() } : {}),
  };
}
