import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerSecurityDeposits() {
  return apiFetch<unknown>('/api/v1/manager/finance/security-deposits', { method: 'GET' });
}

export async function refundManagerSecurityDeposit(id: string, paymentMode: string) {
  return apiFetch<unknown>(`/api/v1/manager/finance/security-deposits/${encodeURIComponent(id)}/refund`, {
    method: 'POST',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify({ paymentMode }),
  });
}

export async function deductManagerSecurityDeposit(id: string, deductionAmountMinor: number, reason: string) {
  return apiFetch<unknown>(`/api/v1/manager/finance/security-deposits/${encodeURIComponent(id)}/deduct`, {
    method: 'POST',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify({ deductionAmountMinor, reason }),
  });
}

