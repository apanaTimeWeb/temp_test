// RESPONSIBILITY: Typed API client for subscriptions_active_subscribers wired to backend /api/v1/superadmin/subscriptions/active-subscribers.
// FLOW: Feature caller -> superadmin_subscriptions_active_subscribers.api.ts -> apiFetch -> backend ActiveSubscribers controller
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/config/superadmin_subscriptions_active_subscribers.url_config';

export const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API,
} as const;

export async function fetchActiveSubscribers(
  params?: Record<string, string | number | boolean | undefined>,
): Promise<ApiResponse<unknown[]>> {
  const qs = params
    ? new URLSearchParams(
        Object.entries(params)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => [k, String(v)]),
      ).toString()
    : '';
  const url = qs
    ? `${SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API.list}?${qs}`
    : SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API.list;
  return apiFetch<unknown[]>(url, { method: 'GET' });
}

export async function dispatchSubscribersWhatsapp(
  payload: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API.whatsappDispatch, {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}
