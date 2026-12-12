import { ADMIN_FINANCE_SECURITY_DEPOSITS_API } from '@/app/frontend_admin/admin_finance/finance_security_deposits/config/admin_finance_security_deposits.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminSecurityDeposits(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_FINANCE_SECURITY_DEPOSITS_API.LIST}${qs}`, { method: 'GET' });
}

export async function settleAdminSecurityDeposit(
  depositId: string,
  body: {
    status: 'REFUNDED' | 'FORFEITED';
    deductionAmountMinor: number;
    deductionReason?: string;
    refundedDate?: string;
  },
  idempotencyKey?: string
) {
  return apiFetch<unknown>(ADMIN_FINANCE_SECURITY_DEPOSITS_API.SETTLE(depositId), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
