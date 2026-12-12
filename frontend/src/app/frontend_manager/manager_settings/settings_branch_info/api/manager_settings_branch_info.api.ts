import { MANAGER_SETTINGS_BRANCH_INFO_API } from '@/app/frontend_manager/manager_settings/settings_branch_info/config/manager_settings_branch_info.url_config';
import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerBranchInfo() {
  return apiFetch<Partial<ManagerSettingsBranchInfoDraft>>(MANAGER_SETTINGS_BRANCH_INFO_API.GET_INFO, {
    method: 'GET',
  });
}

export async function updateManagerBranchInfo(body: Record<string, unknown>, idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_SETTINGS_BRANCH_INFO_API.UPDATE_INFO, {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
