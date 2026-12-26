import { z } from 'zod';
import { ADMIN_FINANCE_AUTO_SUSPEND_API } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/config/admin_finance_auto_suspend.url_config';
import {
  AdminAutoSuspendExecuteResponseSchema,
  AdminAutoSuspendRuleSchema,
  AdminSuspendedMemberSchema,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/schemas/admin_finance_auto_suspend.schemas';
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

export async function fetchAdminAutoSuspendRules(branchId?: string) {
  const params = new URLSearchParams({ limit: '100' });
  if (branchId && branchId.toUpperCase() !== 'ALL') {
    params.set('branchId', branchId);
  }
  const res = await apiFetch<unknown>(`${ADMIN_FINANCE_AUTO_SUSPEND_API.RULES}?${params.toString()}`, { method: 'GET' });
  const data = assertApiSuccess(res, 'Failed to load auto-suspend rules.');
  const list = Array.isArray(data) ? data : [data];
  return z.array(AdminAutoSuspendRuleSchema).parse(list);
}

export async function fetchAdminSuspendedMembersPage(branchId?: string, page = 1, limit = 100) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (branchId && branchId.toUpperCase() !== 'ALL') {
    params.set('branchId', branchId);
  }
  const res = await apiFetch<unknown>(`${ADMIN_FINANCE_AUTO_SUSPEND_API.MEMBERS}?${params.toString()}`, { method: 'GET' });
  const data = assertApiSuccess(res, 'Failed to load suspended members.');
  const rows = Array.isArray(data)
    ? data
    : typeof data === 'object' && data !== null && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return { items: z.array(AdminSuspendedMemberSchema).parse(rows), meta: res.success ? res.meta : undefined };
}

export async function fetchAdminSuspendedMembers(branchId?: string) {
  return (await fetchAdminSuspendedMembersPage(branchId)).items;
}

export async function restoreAdminSuspendedMember(memberId: string, idempotencyKey: string) {
  const res = await apiFetch<unknown>(ADMIN_FINANCE_AUTO_SUSPEND_API.MEMBER_BY_ID(memberId), {
    method: 'PATCH',
    idempotencyKey,
  });
  return assertApiSuccess(res, 'Failed to restore student access.');
}

export async function upsertAdminAutoSuspendRules(
  body: {
    branchId?: string;
    overdueGraceDays?: number;
    maxConsecutiveAbsentDays?: number;
    releaseSeatOnSuspend?: boolean;
    enabled?: boolean;
    sendWhatsappWarning?: boolean;
  },
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(ADMIN_FINANCE_AUTO_SUSPEND_API.RULES, {
    method: 'PUT',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  const data = assertApiSuccess(res, 'Failed to update auto-suspend rule.');
  return AdminAutoSuspendRuleSchema.parse(data);
}

export async function executeAdminAutoSuspend(branchId: string, idempotencyKey: string) {
  const res = await apiFetch<unknown>(ADMIN_FINANCE_AUTO_SUSPEND_API.EXECUTE(branchId), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({}),
  });
  const data = assertApiSuccess(res, 'Failed to execute auto-suspend.');
  return AdminAutoSuspendExecuteResponseSchema.parse(data);
}
