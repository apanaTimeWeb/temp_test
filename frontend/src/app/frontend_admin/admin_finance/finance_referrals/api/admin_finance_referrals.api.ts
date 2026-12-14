import { z } from 'zod';
import { ADMIN_FINANCE_REFERRALS_API } from '@/app/frontend_admin/admin_finance/finance_referrals/config/admin_finance_referrals.url_config';
import {
  AdminFinanceReferralApiSchema,
  AdminFinanceReferralVoucherApiSchema,
} from '@/app/frontend_admin/admin_finance/finance_referrals/schemas/admin_finance_referrals.schemas';
import { apiFetch } from '@/lib/api';

function assertApiSuccess<T>(res: { success: boolean; data?: T; message?: string }, fallbackMsg: string): T {
  if (!res.success || res.data === undefined) {
    throw new Error(res.message && res.message.trim().length > 0 ? res.message : fallbackMsg);
  }
  return res.data;
}

export async function fetchAdminReferrals(branchId?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_FINANCE_REFERRALS_API.LIST}${qs}`, { method: 'GET' });
  const data = assertApiSuccess(res, 'Failed to load referrals.');
  const rows = Array.isArray(data)
    ? data
    : typeof data === 'object' && data !== null && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return z.array(AdminFinanceReferralApiSchema).parse(rows);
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
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(ADMIN_FINANCE_REFERRALS_API.ISSUE_VOUCHER(referralId), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  const data = assertApiSuccess(res, 'Failed to issue referral voucher.');
  return AdminFinanceReferralVoucherApiSchema.parse(data);
}
