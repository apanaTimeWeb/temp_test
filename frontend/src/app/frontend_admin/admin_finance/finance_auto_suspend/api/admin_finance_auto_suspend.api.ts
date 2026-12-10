import { apiFetch, createIdempotencyKey } from '@/app/frontend_admin/lib/api';

export async function fetchAdminAutoSuspendRules(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`/api/v1/admin/finance/auto-suspend/rules${qs}`);
}

export async function upsertAdminAutoSuspendRules(body: {
  branchId?: string;
  graceDays?: number;
  autoSuspendEnabled?: boolean;
  notifyWhatsApp?: boolean;
}) {
  return apiFetch<unknown>('/api/v1/admin/finance/auto-suspend/rules', {
    method: 'PUT',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function executeAdminAutoSuspend(branchId: string) {
  return apiFetch<unknown>(`/api/v1/admin/finance/auto-suspend/execute/${encodeURIComponent(branchId)}`, {
    method: 'POST',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify({}),
  });
}
