/**
 * Fail-closed API boundary. The supplied frontend archive contains no authoritative
 * endpoint/response contract for this domain mapping. Do not treat another domain's
 * payment/refund response as this feature's data.
 */
import type { ManagerFinanceRenewalsPayment,ManagerFinanceRenewalsRefund } from '@/app/frontend_manager/manager_finance/finance_renewals/types/ManagerFinanceRenewalsTypes';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
export const MANAGER_RENEWALS_API_CONTRACT_STATUS = 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const;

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

export async function fetchManagerRenewalsPayments(): Promise<ManagerFinanceRenewalsPayment[]> {
  throw Object.assign(new Error('CONTRACT_NOT_FOUND_IN_WEB_ZIP: authoritative endpoint/response contract is not supplied.'), { code: 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const, status: 501 as const });
}

export async function fetchManagerRenewalsRefunds(): Promise<ManagerFinanceRenewalsRefund[]> {
  throw Object.assign(new Error('CONTRACT_NOT_FOUND_IN_WEB_ZIP: authoritative endpoint/response contract is not supplied.'), { code: 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const, status: 501 as const });
}

