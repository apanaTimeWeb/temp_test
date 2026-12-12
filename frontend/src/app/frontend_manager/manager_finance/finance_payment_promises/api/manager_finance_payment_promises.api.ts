import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerPaymentPromises() {
  return apiFetch<unknown>('/api/v1/manager/finance/payment-promises', { method: 'GET' });
}

export async function markManagerPaymentPromisePaid(id: string) {
  return apiFetch<unknown>(`/api/v1/manager/finance/payment-promises/${encodeURIComponent(id)}/mark-paid`, {
    method: 'POST',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify({}),
  });
}

