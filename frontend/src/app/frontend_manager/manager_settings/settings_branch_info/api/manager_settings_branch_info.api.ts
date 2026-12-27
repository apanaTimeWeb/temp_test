import { MANAGER_SETTINGS_BRANCH_INFO_API } from '@/app/frontend_manager/manager_settings/settings_branch_info/config/manager_settings_branch_info.url_config';
import {
  ManagerSettingsBranchInfoApiResponseSchema,
  ManagerSettingsBranchInfoWifiCredentialsSchema,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoApiSchema';
import { StatusCodes } from 'http-status-codes';
import type { z } from 'zod';

export type ManagerBranchWifiCredentialsPayload = z.infer<typeof ManagerSettingsBranchInfoWifiCredentialsSchema>;
import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';

const HTTP_BAD_GATEWAY = StatusCodes.BAD_GATEWAY;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from server.',
    requestId,
    statusCode: HTTP_BAD_GATEWAY,
    errorCode: 'INVALID_RESPONSE_SCHEMA',
  };
}

export async function fetchManagerBranchInfo(): Promise<ApiResponse<Partial<ManagerSettingsBranchInfoDraft>>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_BRANCH_INFO_API.GET_INFO, {
    method: 'GET',
  });
  if (!res.success) return res;

  const parsed = ManagerSettingsBranchInfoApiResponseSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<Partial<ManagerSettingsBranchInfoDraft>>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function fetchManagerBranchWifiCredentials(): Promise<ApiResponse<ManagerBranchWifiCredentialsPayload>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_BRANCH_INFO_API.WIFI_CREDENTIALS, {
    method: 'GET',
    cache: 'no-store',
  });
  if (!res.success) return res;

  const parsed = ManagerSettingsBranchInfoWifiCredentialsSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerBranchWifiCredentialsPayload>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function updateManagerBranchInfo(
  body: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<Partial<ManagerSettingsBranchInfoDraft>>> {
  const res = await apiFetch<unknown>(MANAGER_SETTINGS_BRANCH_INFO_API.UPDATE_INFO, {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;

  const parsed = ManagerSettingsBranchInfoApiResponseSchema.safeParse(res.data ?? {});
  if (!parsed.success) return invalidContractResponse<Partial<ManagerSettingsBranchInfoDraft>>(res.requestId);

  return { ...res, data: parsed.data };
}
