import { z } from 'zod';
import { ADMIN_FINANCE_REFERRALS_API } from '@/app/frontend_admin/admin_finance/finance_referrals/config/admin_finance_referrals.url_config';
import {
  AdminFinanceReferralApiSchema,
  AdminFinanceReferralVoucherApiSchema,
} from '@/app/frontend_admin/admin_finance/finance_referrals/schemas/admin_finance_referrals.schemas';
import { apiFetch } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';

function assertApiSuccess<T>(
  res: { success: boolean; data?: T; message?: string; errorCode?: string; statusCode?: number; requestId?: string },
  fallbackMsg: string,
): T {
  if (!res.success || res.data === undefined) {
    throw new ApiResponseError(res.message && res.message.trim().length > 0 ? res.message : fallbackMsg, {
      errorCode: res.errorCode,
      statusCode: res.statusCode,
      requestId: res.requestId,
    });
  }
  return res.data;
}

export async function fetchAdminReferrals(opts?: {
  branchId?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}) {
  const params = new URLSearchParams({ limit: '100' });
  if (opts?.branchId && opts.branchId.toUpperCase() !== 'ALL') params.set('branchId', opts.branchId);
  if (opts?.dateFrom) params.set('dateFrom', opts.dateFrom);
  if (opts?.dateTo) params.set('dateTo', opts.dateTo);
  if (opts?.search?.trim()) params.set('search', opts.search.trim());
  const res = await apiFetch<unknown>(`${ADMIN_FINANCE_REFERRALS_API.LIST}?${params.toString()}`, { method: 'GET' });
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
