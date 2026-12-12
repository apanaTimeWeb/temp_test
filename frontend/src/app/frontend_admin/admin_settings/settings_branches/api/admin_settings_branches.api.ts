import { ADMIN_SETTINGS_BRANCHES_API } from '@/app/frontend_admin/admin_settings/settings_branches/config/admin_settings_branches.url_config';
import { apiFetch as appApiFetch, createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { apiFetch } from '@/lib/api';

export async function fetchAdminSettingsBranches(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return appApiFetch<unknown>(`${ADMIN_SETTINGS_BRANCHES_API.LIST}${qs}`);
}

export async function fetchAdminSettingsBranchesEnvelope(branchId?: string) {
  const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_SETTINGS_BRANCHES_API.LIST}${qs}`, { method: 'GET' });
}

export async function upsertAdminSettingsBranch(
  branchId: string,
  body: Record<string, unknown>,
  idempotencyKey?: string
) {
  return appApiFetch<unknown>(ADMIN_SETTINGS_BRANCHES_API.BY_ID(branchId), {
    method: 'PUT',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function upsertAdminSettingsBranchEnvelope(
  branchId: string,
  body: Record<string, unknown>,
  idempotencyKey?: string
) {
  return apiFetch<unknown>(ADMIN_SETTINGS_BRANCHES_API.BY_ID(branchId), {
    method: 'PUT',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
