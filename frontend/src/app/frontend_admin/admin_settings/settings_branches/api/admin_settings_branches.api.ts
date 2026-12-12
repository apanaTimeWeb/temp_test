import { apiFetch as appApiFetch, createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { apiFetch } from '@/lib/api';

export async function fetchAdminSettingsBranches(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return appApiFetch<unknown>(`/api/v1/admin/settings/branches${qs}`);
}

export async function fetchAdminSettingsBranchesEnvelope(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`/api/v1/admin/settings/branches${qs}`, { method: 'GET' });
}

export async function upsertAdminSettingsBranch(branchId: string, body: Record<string, unknown>) {
  return appApiFetch<unknown>(`/api/v1/admin/settings/branches/${encodeURIComponent(branchId)}`, {
    method: 'PUT',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function upsertAdminSettingsBranchEnvelope(branchId: string, body: Record<string, unknown>) {
  return apiFetch<unknown>(`/api/v1/admin/settings/branches/${encodeURIComponent(branchId)}`, {
    method: 'PUT',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
