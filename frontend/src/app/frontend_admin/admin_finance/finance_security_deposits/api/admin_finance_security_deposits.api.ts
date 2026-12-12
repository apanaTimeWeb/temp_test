import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminSecurityDeposits(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`/api/v1/admin/finance/security-deposits${qs}`, { method: 'GET' });
}

export async function settleAdminSecurityDeposit(
  depositId: string,
  body: {
    status: 'REFUNDED' | 'FORFEITED';
    deductionAmountMinor: number;
    deductionReason?: string;
    refundedDate?: string;
  },
) {
  return apiFetch<unknown>(`/api/v1/admin/finance/security-deposits/${encodeURIComponent(depositId)}/settle`, {
    method: 'PATCH',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
