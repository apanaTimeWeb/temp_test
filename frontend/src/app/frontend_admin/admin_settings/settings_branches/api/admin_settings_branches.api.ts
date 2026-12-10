import { apiFetch, createIdempotencyKey } from '@/app/frontend_admin/lib/api';

export async function fetchAdminSettingsBranches(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`/api/v1/admin/settings/branches${qs}`);
}

export async function upsertAdminSettingsBranch(branchId: string, body: Record<string, unknown>) {
  return apiFetch<unknown>(`/api/v1/admin/settings/branches/${encodeURIComponent(branchId)}`, {
    method: 'PUT',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
