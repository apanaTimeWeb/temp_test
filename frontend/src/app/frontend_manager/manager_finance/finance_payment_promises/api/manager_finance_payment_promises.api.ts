import { MANAGER_FINANCE_PAYMENT_PROMISES_API } from '@/app/frontend_manager/manager_finance/finance_payment_promises/config/manager_finance_payment_promises.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerPaymentPromises() {
  return apiFetch<unknown>(MANAGER_FINANCE_PAYMENT_PROMISES_API.LIST, { method: 'GET' });
}

export async function markManagerPaymentPromisePaid(id: string, idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_FINANCE_PAYMENT_PROMISES_API.MARK_PAID(id), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({}),
  });
}

