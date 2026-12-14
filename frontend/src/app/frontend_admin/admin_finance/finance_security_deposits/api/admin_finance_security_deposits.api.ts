import { z } from 'zod';
import { ADMIN_FINANCE_SECURITY_DEPOSITS_API } from '@/app/frontend_admin/admin_finance/finance_security_deposits/config/admin_finance_security_deposits.url_config';
import {
  AdminFinanceSecurityDepositApiSchema,
  AdminFinanceSecurityDepositSettleApiSchema,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/schemas/admin_finance_security_deposits.schemas';
import { apiFetch } from '@/lib/api';

function assertApiSuccess<T>(res: { success: boolean; data?: T; message?: string }, fallbackMsg: string): T {
  if (!res.success || res.data === undefined) {
    throw new Error(res.message && res.message.trim().length > 0 ? res.message : fallbackMsg);
  }
  return res.data;
}

export async function fetchAdminSecurityDeposits(branchId?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_FINANCE_SECURITY_DEPOSITS_API.LIST}${qs}`, { method: 'GET' });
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
    status: 'REFUNDED' | 'FORFEITED';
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
