import { z } from 'zod';
import { ADMIN_FINANCE_SECURITY_DEPOSITS_API } from '@/app/frontend_admin/admin_finance/finance_security_deposits/config/admin_finance_security_deposits.url_config';
import {
  AdminFinanceSecurityDepositApiSchema,
  AdminFinanceSecurityDepositMemberOptionSchema,
  AdminFinanceSecurityDepositSettleApiSchema,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/schemas/admin_finance_security_deposits.schemas';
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

export interface FetchAdminSecurityDepositsParams {
  branchId?: string;
  status?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export async function fetchAdminSecurityDeposits(
  branchIdOrParams?: string | FetchAdminSecurityDepositsParams,
) {
  const params: FetchAdminSecurityDepositsParams =
    typeof branchIdOrParams === 'string' ? { branchId: branchIdOrParams } : (branchIdOrParams ?? {});
  const limit = params.limit ?? 100;
  const fetchOne = async (page: number) => {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (params.branchId && params.branchId.toUpperCase() !== 'ALL') qs.set('branchId', params.branchId);
    if (params.status && params.status.trim().toLowerCase() !== 'all') qs.set('status', params.status.trim().toUpperCase());
    if (params.search && params.search.trim()) qs.set('search', params.search.trim());
    if (params.dateFrom && params.dateFrom.trim()) qs.set('dateFrom', params.dateFrom.trim());
    if (params.dateTo && params.dateTo.trim()) qs.set('dateTo', params.dateTo.trim());
    const res = await apiFetch<unknown>(`${ADMIN_FINANCE_SECURITY_DEPOSITS_API.LIST}?${qs.toString()}`, { method: 'GET' });
    const data = assertApiSuccess(res, 'Failed to load security deposits.');
    const rows = Array.isArray(data)
      ? data
      : typeof data === 'object' && data !== null && Array.isArray((data as { items?: unknown }).items)
        ? (data as { items: unknown[] }).items
        : [];
    return { items: z.array(AdminFinanceSecurityDepositApiSchema).parse(rows), meta: res.success ? res.meta : undefined };
  };
  if (params.page && params.page > 0) return (await fetchOne(params.page)).items;
  const first = await fetchOne(1);
  const byId = new Map(first.items.map((r) => [String(r.id), r]));
  const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / limit)) || 1));
  for (let p = 2; p <= totalPages; p++) {
    for (const r of (await fetchOne(p)).items) byId.set(String(r.id), r);
  }
  return Array.from(byId.values());
}

export async function settleAdminSecurityDeposit(
  depositId: string,
  body: {
    status: 'HELD' | 'REFUNDED' | 'FORFEITED';
    deductionAmountMinor?: number;
    deductionDeltaMinor?: number;
    deductionReason?: string;
    refundedDate?: string;
    refundMode?: 'CASH' | 'UPI' | 'BANK' | 'BANK_TRANSFER';
    transactionRef?: string;
  },
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(ADMIN_FINANCE_SECURITY_DEPOSITS_API.SETTLE(depositId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  const data = assertApiSuccess(res, 'Failed to settle security deposit.');
  return AdminFinanceSecurityDepositSettleApiSchema.parse(data);
}

export async function fetchAdminSecurityDepositMemberOptions(
  params: { branchId?: string; search?: string; limit?: number },
  signal?: AbortSignal,
) {
  const qs = new URLSearchParams({ limit: String(params.limit ?? 25) });
  if (params.branchId && params.branchId.toUpperCase() !== 'ALL') qs.set('branchId', params.branchId);
  if (params.search && params.search.trim()) qs.set('search', params.search.trim());
  const res = await apiFetch<unknown>(`${ADMIN_FINANCE_SECURITY_DEPOSITS_API.MEMBERS}?${qs.toString()}`, {
    method: 'GET',
    ...(signal ? { signal } : {}),
  });
  const data = assertApiSuccess(res, 'Failed to load members.');
  return z.array(AdminFinanceSecurityDepositMemberOptionSchema).parse(Array.isArray(data) ? data : []);
}

export async function collectAdminSecurityDeposit(
  body: { branchId: string; memberId: string; depositAmountMinor: number; currency?: string; collectedDate: string; seatCode?: string },
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(ADMIN_FINANCE_SECURITY_DEPOSITS_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  return assertApiSuccess(res, 'Failed to collect security deposit.');
}
