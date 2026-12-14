import { MANAGER_FINANCE_SUBSCRIPTIONS_API } from '@/app/frontend_manager/manager_finance/finance_subscriptions/config/manager_finance_subscriptions.url_config';
import { ManagerFinanceSubscriptionsListSchema } from '@/app/frontend_manager/manager_finance/finance_subscriptions/schemas/ManagerFinanceSubscriptionsApiSchema';
import { apiFetch, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from subscriptions service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
}

export async function fetchManagerSubscriptions() {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_SUBSCRIPTIONS_API.LIST, { method: 'GET' });
  if (!res.success || !res.data) return res;
  const parsed = ManagerFinanceSubscriptionsListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  const rawList = Array.isArray(parsed.data) ? parsed.data : parsed.data.items;
  const todayMs = new Date().setHours(0, 0, 0, 0);
  const normalized = rawList.map((r) => {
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

export async function cancelManagerSubscription(id: string, idempotencyKey: string) {
  return apiFetch<unknown>(MANAGER_FINANCE_SUBSCRIPTIONS_API.CANCEL(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({}),
  });
}
