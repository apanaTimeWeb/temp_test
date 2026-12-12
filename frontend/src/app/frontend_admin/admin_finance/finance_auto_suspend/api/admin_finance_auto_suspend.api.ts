import { apiFetch as appApiFetch, createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { apiFetch } from '@/lib/api';

export async function fetchAdminAutoSuspendRules(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return appApiFetch<unknown>(`/api/v1/admin/finance/auto-suspend/rules${qs}`);
}

export async function fetchAdminAutoSuspendRulesEnvelope(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`/api/v1/admin/finance/auto-suspend/rules${qs}`, { method: 'GET' });
}

export async function fetchAdminSuspendedMembers(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`/api/v1/admin/members${qs}`, { method: 'GET' });
}

export async function restoreAdminSuspendedMember(memberId: string) {
  return apiFetch<unknown>(`/api/v1/admin/members/${encodeURIComponent(memberId)}`, {
    method: 'PATCH',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify({ status: 'ACTIVE' }),
  });
}

export async function upsertAdminAutoSuspendRules(body: {
  branchId?: string;
  overdueGraceDays?: number;
  enabled?: boolean;
  sendWhatsappWarning?: boolean;
}) {
  return appApiFetch<unknown>('/api/v1/admin/finance/auto-suspend/rules', {
    method: 'PUT',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function executeAdminAutoSuspend(branchId: string) {
  return appApiFetch<unknown>(`/api/v1/admin/finance/auto-suspend/execute/${encodeURIComponent(branchId)}`, {
    method: 'POST',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify({}),
  });
}
