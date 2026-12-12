import { MANAGER_FINANCE_RENEWALS_API } from '@/app/frontend_manager/manager_finance/finance_renewals/config/manager_finance_renewals.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerRenewals() {
  return apiFetch<unknown>(MANAGER_FINANCE_RENEWALS_API.LIST, { method: 'GET' });
}

export async function renewManagerStudentSubscription(
  id: string,
  body: { planId: string; amountPaidMinor: number; paymentMode: string },
  idempotencyKey?: string,
) {
  return apiFetch<unknown>(MANAGER_FINANCE_RENEWALS_API.RENEW(id), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

