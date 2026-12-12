import { ADMIN_FINANCE_REFERRALS_API } from '@/app/frontend_admin/admin_finance/finance_referrals/config/admin_finance_referrals.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchAdminReferrals(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_FINANCE_REFERRALS_API.LIST}${qs}`, { method: 'GET' });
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
  idempotencyKey?: string
) {
  return apiFetch<unknown>(ADMIN_FINANCE_REFERRALS_API.ISSUE_VOUCHER(referralId), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
