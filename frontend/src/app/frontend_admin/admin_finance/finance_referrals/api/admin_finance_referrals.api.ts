import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminReferrals(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`/api/v1/admin/finance/referrals${qs}`, { method: 'GET' });
}

export async function issueAdminReferralVoucher(
  referralId: string,
  body: {
    amountMinor: number;
    mode: 'CASH_UPI' | 'FEE_ADJUSTMENT';
    utrReference?: string;
    authorizedBy: string;
    notes?: string;
  },
) {
  return apiFetch<unknown>(`/api/v1/admin/finance/referrals/${encodeURIComponent(referralId)}/vouchers`, {
    method: 'POST',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
