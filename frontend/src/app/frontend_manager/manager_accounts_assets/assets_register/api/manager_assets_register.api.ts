import { MANAGER_ASSETS_REGISTER_API } from '@/app/frontend_manager/manager_accounts_assets/assets_register/config/manager_assets_register.url_config';
import {
  ManagerAssetsRegisterExportCsvSchema,
  ManagerAssetsRegisterItemSchema,
  ManagerAssetsRegisterListSchema,
  type ManagerAssetsRegisterExportCsvResult,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/schemas/ManagerAssetsRegisterApiSchema';
import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';

const HTTP_BAD_GATEWAY = 502;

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

export async function fetchManagerAssetsRegister(): Promise<ApiResponse<ManagerAssetsRegisterAsset[]>> {
  const res = await apiFetch<unknown>(MANAGER_ASSETS_REGISTER_API.LIST, { method: 'GET' });
  if (!res.success) return res;

  const parsed = ManagerAssetsRegisterListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerAssetsRegisterAsset[]>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function createManagerAsset(
  body: {
    branchId?: string;
    name: string;
    category: string;
    locationWithinBranch?: string;
    purchaseDate?: string;
    purchaseCostMinor: number;
  },
  idempotencyKey: string,
): Promise<ApiResponse<ManagerAssetsRegisterAsset>> {
  const res = await apiFetch<unknown>(MANAGER_ASSETS_REGISTER_API.CREATE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;

  const parsed = ManagerAssetsRegisterItemSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerAssetsRegisterAsset>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function updateManagerAssetStatus(
  id: string,
  status: string,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerAssetsRegisterAsset>> {
  const res = await apiFetch<unknown>(MANAGER_ASSETS_REGISTER_API.UPDATE(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ status }),
  });
  if (!res.success) return res;

  const parsed = ManagerAssetsRegisterItemSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerAssetsRegisterAsset>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function deleteManagerAsset(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ deleted: boolean }>> {
  const res = await apiFetch<unknown>(MANAGER_ASSETS_REGISTER_API.DELETE(id), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (!res.success) return res;

  return { ...res, data: { deleted: true } };
}

export async function exportManagerAssetsRegisterReport(): Promise<ApiResponse<ManagerAssetsRegisterExportCsvResult>> {
  const res = await apiFetch<unknown>(MANAGER_ASSETS_REGISTER_API.EXPORT_CSV, { method: 'GET' });
  if (!res.success) return res;

  const parsed = ManagerAssetsRegisterExportCsvSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerAssetsRegisterExportCsvResult>(res.requestId);

  return { ...res, data: parsed.data };
}
