import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerRenewals() {
  return apiFetch<unknown>('/api/v1/manager/finance/renewals', { method: 'GET' });
}

export async function renewManagerStudentSubscription(
  id: string,
  body: { planId: string; amountPaidMinor: number; paymentMode: string },
) {
  return apiFetch<unknown>(`/api/v1/manager/finance/renewals/${encodeURIComponent(id)}/renew`, {
    method: 'POST',
    headers: { 'Idempotency-Key': createIdempotencyKey() },
    body: JSON.stringify(body),
  });
}

