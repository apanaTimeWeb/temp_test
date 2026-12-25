import { ADMIN_FINANCE_REFERRALS_API } from '@/app/frontend_admin/admin_finance/finance_referrals/config/admin_finance_referrals.url_config';
import {
  AdminFinanceReferralsListResponseSchema,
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
  const fetchOne = async (page: number) => {
    const params = new URLSearchParams({ page: String(page), limit: '100' });
    if (opts?.branchId && opts.branchId.toUpperCase() !== 'ALL') params.set('branchId', opts.branchId);
    if (opts?.dateFrom) params.set('dateFrom', opts.dateFrom);
    if (opts?.dateTo) params.set('dateTo', opts.dateTo);
    if (opts?.search?.trim()) params.set('search', opts.search.trim());
    const res = await apiFetch<unknown>(`${ADMIN_FINANCE_REFERRALS_API.LIST}?${params.toString()}`, { method: 'GET' });
    const data = assertApiSuccess(res, 'Failed to load referrals.');
    const parsed = AdminFinanceReferralsListResponseSchema.parse(data);
    const items = Array.isArray(parsed) ? parsed : parsed.items;
    return { items, meta: res.success ? res.meta : undefined };
  };
  const first = await fetchOne(1);
  const byId = new Map(first.items.map((r) => [String(r.id), r]));
  const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / 100)) || 1));
  for (let p = 2; p <= totalPages; p++) {
    for (const r of (await fetchOne(p)).items) byId.set(String(r.id), r);
  }
  return Array.from(byId.values());
}

export async function issueAdminReferralVoucher(
  referralId: string,
  body: {
    amountMinor: number;
    mode: 'CASH_UPI' | 'FEE_ADJUSTMENT';
    utrReference?: string;
    studentUpi?: string;
    subChannel?: string;
    invoiceCreditNote?: string;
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

export async function createAdminReferral(
  body: {
    branchId: string;
    referrerMemberId: string;
    referredMemberNames?: string[];
    bonusEarnedMinor: number;
    currency?: string;
  },
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(ADMIN_FINANCE_REFERRALS_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  return assertApiSuccess(res, 'Failed to create referral record.');
}

export async function deleteAdminReferral(referralId: string, idempotencyKey: string) {
  const res = await apiFetch<unknown>(ADMIN_FINANCE_REFERRALS_API.DELETE(referralId), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (!res.success) {
    throw new ApiResponseError(
      res.message && res.message.trim().length > 0 ? res.message : 'Failed to delete referral record.',
      {
        errorCode: res.errorCode,
        statusCode: res.statusCode,
        requestId: res.requestId,
      },
    );
  }
  return res.data ?? null;
}
