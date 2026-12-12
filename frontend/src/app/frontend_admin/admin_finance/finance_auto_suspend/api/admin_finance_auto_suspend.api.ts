import { ADMIN_FINANCE_AUTO_SUSPEND_API } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/config/admin_finance_auto_suspend.url_config';
import { apiFetch as appApiFetch, createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { apiFetch } from '@/lib/api';

export async function fetchAdminAutoSuspendRules(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return appApiFetch<unknown>(`${ADMIN_FINANCE_AUTO_SUSPEND_API.RULES}${qs}`);
}

export async function fetchAdminAutoSuspendRulesEnvelope(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_FINANCE_AUTO_SUSPEND_API.RULES}${qs}`, { method: 'GET' });
}

export async function fetchAdminSuspendedMembers(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_FINANCE_AUTO_SUSPEND_API.MEMBERS}${qs}`, { method: 'GET' });
}

export async function restoreAdminSuspendedMember(memberId: string, idempotencyKey?: string) {
  return apiFetch<unknown>(ADMIN_FINANCE_AUTO_SUSPEND_API.MEMBER_BY_ID(memberId), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({ status: 'ACTIVE' }),
  });
}

export async function upsertAdminAutoSuspendRules(
  body: {
    branchId?: string;
    overdueGraceDays?: number;
    enabled?: boolean;
    sendWhatsappWarning?: boolean;
  },
  idempotencyKey?: string
) {
  return appApiFetch<unknown>(ADMIN_FINANCE_AUTO_SUSPEND_API.RULES, {
    method: 'PUT',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function executeAdminAutoSuspend(branchId: string, idempotencyKey?: string) {
  return appApiFetch<unknown>(ADMIN_FINANCE_AUTO_SUSPEND_API.EXECUTE(branchId), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({}),
  });
}
