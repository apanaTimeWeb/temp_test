/**
 * Fail-closed API boundary. The supplied frontend archive contains no authoritative
 * endpoint/response contract for this domain mapping. Do not treat another domain's
 * payment/refund response as this feature's data.
 */
import { apiFetch } from '@/lib/api';

export const MANAGER_SUBSCRIPTIONS_API_CONTRACT_STATUS = 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const;

export async function fetchManagerSubscriptions() {
  const res = await apiFetch<unknown>('/api/v1/manager/finance/subscriptions', { method: 'GET' });
  if (!res.success || !res.data) return res;
  const rawList = Array.isArray(res.data)
    ? res.data
    : Array.isArray((res.data as { items?: unknown[] } | null)?.items)
      ? (res.data as { items: unknown[] }).items
      : [];
  const todayMs = new Date().setHours(0, 0, 0, 0);
  const normalized = rawList.map((item) => {
    const r = (item ?? {}) as Record<string, unknown>;
    const endMs = r.endDate ? new Date(String(r.endDate)).setHours(0, 0, 0, 0) : NaN;
    const computedDaysLeft = Number.isFinite(endMs)
      ? Math.round((endMs - todayMs) / (1000 * 60 * 60 * 24))
      : 0;
    const rawStatus = String(r.status ?? 'active').toLowerCase();
    const status =
      rawStatus === 'expired' || rawStatus === 'suspended' || rawStatus === 'cancelled'
        ? rawStatus
        : 'active';
    return {
      ...r,
      plan: String(r.plan ?? r.planName ?? 'Standard'),
      shift: String(r.shift ?? r.shiftName ?? 'Full Day'),
      base: typeof r.base === 'number' ? r.base : Number(r.baseAmountMinor ?? 0),
      discount: typeof r.discount === 'number' ? r.discount : Number(r.discountMinor ?? 0),
      total: typeof r.total === 'number' ? r.total : Number(r.totalAmountMinor ?? 0),
      paid: typeof r.paid === 'number' ? r.paid : Number(r.paidAmountMinor ?? 0),
      due: typeof r.due === 'number' ? r.due : Number(r.dueAmountMinor ?? 0),
      daysLeft: typeof r.daysLeft === 'number' ? r.daysLeft : computedDaysLeft,
      status,
    };
  });
  return { ...res, data: normalized };
}

export async function fetchManagerSubscriptionsPayments(): Promise<never[]> {
  throw Object.assign(new Error('CONTRACT_NOT_FOUND_IN_WEB_ZIP: authoritative endpoint/response contract is not supplied.'), { code: 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const, status: 501 as const });
}

export async function fetchManagerSubscriptionsRefunds(): Promise<never[]> {
  throw Object.assign(new Error('CONTRACT_NOT_FOUND_IN_WEB_ZIP: authoritative endpoint/response contract is not supplied.'), { code: 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const, status: 501 as const });
}

