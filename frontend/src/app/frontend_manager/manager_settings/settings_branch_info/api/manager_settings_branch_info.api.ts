import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerBranchInfo() {
  return apiFetch<Partial<ManagerSettingsBranchInfoDraft>>('/api/v1/manager/settings/branch-info', {
    method: 'GET',
  });
}

export async function updateManagerBranchInfo(body: Record<string, unknown>) {
  return apiFetch<unknown>('/api/v1/manager/settings/branch-info', {
    method: 'PATCH',
    headers: { 'Idempotency-Key': createIdempotencyKey() },
    body: JSON.stringify(body),
  });
}
