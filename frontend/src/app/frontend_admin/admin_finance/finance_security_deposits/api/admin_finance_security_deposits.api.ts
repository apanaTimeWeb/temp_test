import { z } from 'zod';
import { ADMIN_FINANCE_SECURITY_DEPOSITS_API } from '@/app/frontend_admin/admin_finance/finance_security_deposits/config/admin_finance_security_deposits.url_config';
import {
  AdminFinanceSecurityDepositApiSchema,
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
    typeof branchIdOrParams === 'string'
      ? { branchId: branchIdOrParams }
      : (branchIdOrParams ?? {});
  const qs = new URLSearchParams();
  qs.set('limit', String(params.limit ?? 100));
  if (params.page && params.page > 0) qs.set('page', String(params.page));
  if (params.branchId && params.branchId.toUpperCase() !== 'ALL') qs.set('branchId', params.branchId);
  if (params.status && params.status.trim().toLowerCase() !== 'all') qs.set('status', params.status.trim().toUpperCase());
  if (params.search && params.search.trim()) qs.set('search', params.search.trim());
  if (params.dateFrom && params.dateFrom.trim()) qs.set('dateFrom', params.dateFrom.trim());
  if (params.dateTo && params.dateTo.trim()) qs.set('dateTo', params.dateTo.trim());
  const querySuffix = qs.toString() ? `?${qs.toString()}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_FINANCE_SECURITY_DEPOSITS_API.LIST}${querySuffix}`, { method: 'GET' });
  const data = assertApiSuccess(res, 'Failed to load security deposits.');
  const rows = Array.isArray(data)
    ? data
    : typeof data === 'object' && data !== null && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return z.array(AdminFinanceSecurityDepositApiSchema).parse(rows);
}

export async function settleAdminSecurityDeposit(
  depositId: string,
  body: {
    status: 'HELD' | 'REFUNDED' | 'FORFEITED';
    deductionAmountMinor: number;
    deductionReason?: string;
    refundedDate?: string;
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
