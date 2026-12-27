import { ADMIN_SETTINGS_BRANCHES_API } from '@/app/frontend_admin/admin_settings/settings_branches/config/admin_settings_branches.url_config';
import { ADMIN_SETTINGS_BRANCHES_HTTP_STATUS } from '@/app/frontend_admin/admin_settings/settings_branches/constants/admin_settings_branches.constants';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';

function extractBranchRows(data: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(data)) return data as Array<Record<string, unknown>>;
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: Array<Record<string, unknown>> }).items;
  }
  return [];
}

export async function fetchAdminSettingsBranchesEnvelope(branchId?: string): Promise<ApiResponse<Array<Record<string, unknown>>>> {
  const baseParams = new URLSearchParams({ limit: '100' });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    baseParams.set('branchId', branchId);
  }
  const combined: Array<Record<string, unknown>> = [];
  let page = 1;
  let totalPages = 1;
  let lastRes: ApiResponse<unknown> | null = null;
  do {
    const params = new URLSearchParams(baseParams);
    params.set('page', String(page));
    const res = await apiFetch<ApiResponse<unknown>>(`${ADMIN_SETTINGS_BRANCHES_API.LIST}?${params.toString()}`, { method: 'GET' });
    lastRes = res;
    if (!res.success) return res;
    combined.push(...extractBranchRows(res.data));
    const metaTotal = res.meta && typeof res.meta.totalPages === 'number' && res.meta.totalPages > 0 ? res.meta.totalPages : 1;
    totalPages = metaTotal;
    page += 1;
  } while (page <= totalPages && page <= 20);
  if (!lastRes || !lastRes.success) {
    return {
      success: false,
      message: 'Failed to load branches',
      data: null,
      errorCode: 'EMPTY_RESPONSE',
      statusCode: ADMIN_SETTINGS_BRANCHES_HTTP_STATUS.INTERNAL_SERVER_ERROR,
      requestId: 'settings-branches-empty',
    };
  }
  return {
    ...lastRes,
    data: combined,
  };
}

export async function fetchAdminSettingsBranchQuotaEnvelope(): Promise<ApiResponse<Record<string, unknown>>> {
  return apiFetch<ApiResponse<Record<string, unknown>>>(ADMIN_SETTINGS_BRANCHES_API.QUOTA, { method: 'GET' });
}

export async function fetchAdminSettingsBranchManagerOptionsEnvelope(branchId?: string): Promise<ApiResponse<Array<Record<string, unknown>>>> {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL'
    ? `?${new URLSearchParams({ branchId }).toString()}`
    : '';
  return apiFetch<ApiResponse<Array<Record<string, unknown>>>>(`${ADMIN_SETTINGS_BRANCHES_API.MANAGER_OPTIONS}${qs}`, { method: 'GET' });
}

export async function createAdminSettingsBranchEnvelope(
  body: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<ApiResponse<unknown>>(ADMIN_SETTINGS_BRANCHES_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function upsertAdminSettingsBranchEnvelope(
  branchId: string,
  body: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<ApiResponse<unknown>>(ADMIN_SETTINGS_BRANCHES_API.BY_ID(branchId), {
    method: 'PUT',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}
