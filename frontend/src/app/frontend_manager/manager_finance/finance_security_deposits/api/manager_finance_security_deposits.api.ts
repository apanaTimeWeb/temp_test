import { MANAGER_FINANCE_SECURITY_DEPOSITS_API } from '@/app/frontend_manager/manager_finance/finance_security_deposits/config/manager_finance_security_deposits.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerSecurityDeposits() {
  return apiFetch<unknown>(MANAGER_FINANCE_SECURITY_DEPOSITS_API.LIST, { method: 'GET' });
}

export async function refundManagerSecurityDeposit(id: string, paymentMode: string, idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_FINANCE_SECURITY_DEPOSITS_API.REFUND(id), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({ paymentMode }),
  });
}

export async function deductManagerSecurityDeposit(
  id: string,
  deductionAmountMinor: number,
  reason: string,
  idempotencyKey?: string,
) {
  return apiFetch<unknown>(MANAGER_FINANCE_SECURITY_DEPOSITS_API.DEDUCT(id), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({ deductionAmountMinor, reason }),
  });
}

