/**
 * Fail-closed API boundary. The supplied frontend archive contains no authoritative
 * endpoint/response contract for this domain mapping. Do not treat another domain's
 * payment/refund response as this feature's data.
 */
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export const MANAGER_SECURITY_DEPOSITS_API_CONTRACT_STATUS = 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const;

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

export async function fetchManagerSecurityDepositsPayments(): Promise<never[]> {
  throw Object.assign(new Error('CONTRACT_NOT_FOUND_IN_WEB_ZIP: authoritative endpoint/response contract is not supplied.'), { code: 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const, status: 501 as const });
}

export async function fetchManagerSecurityDepositsRefunds(): Promise<never[]> {
  throw Object.assign(new Error('CONTRACT_NOT_FOUND_IN_WEB_ZIP: authoritative endpoint/response contract is not supplied.'), { code: 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const, status: 501 as const });
}

