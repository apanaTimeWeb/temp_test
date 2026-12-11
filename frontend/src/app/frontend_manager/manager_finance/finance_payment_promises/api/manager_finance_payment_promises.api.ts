/**
 * Fail-closed API boundary. The supplied frontend archive contains no authoritative
 * endpoint/response contract for this domain mapping. Do not treat another domain's
 * payment/refund response as this feature's data.
 */
import type { ManagerFinancePaymentPromisesPayment,ManagerFinancePaymentPromisesRefund } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
export const MANAGER_PAYMENT_PROMISES_API_CONTRACT_STATUS = 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const;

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

export async function fetchManagerPaymentPromisesPayments(): Promise<ManagerFinancePaymentPromisesPayment[]> {
  throw Object.assign(new Error('CONTRACT_NOT_FOUND_IN_WEB_ZIP: authoritative endpoint/response contract is not supplied.'), { code: 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const, status: 501 as const });
}

export async function fetchManagerPaymentPromisesRefunds(): Promise<ManagerFinancePaymentPromisesRefund[]> {
  throw Object.assign(new Error('CONTRACT_NOT_FOUND_IN_WEB_ZIP: authoritative endpoint/response contract is not supplied.'), { code: 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const, status: 501 as const });
}

