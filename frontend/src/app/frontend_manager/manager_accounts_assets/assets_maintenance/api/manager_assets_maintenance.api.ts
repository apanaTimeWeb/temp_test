import { MANAGER_ASSETS_MAINTENANCE_API } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/config/manager_assets_maintenance.url_config';
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceTable';
import {
  ManagerAssetsMaintenanceExportCsvSchema,
  ManagerAssetsMaintenanceItemSchema,
  ManagerAssetsMaintenanceListSchema,
  ManagerMaintenanceAssetsOptionsSchema,
  type ManagerAssetsMaintenanceExportCsvResult,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/schemas/ManagerAssetsMaintenanceApiSchema';
import { apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  const failure: ApiFailure = {
    success: false,
    data: null,
    message: 'Unexpected response format from assets maintenance service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
  return failure;
}

export async function fetchManagerAssetsMaintenance(): Promise<ApiResponse<MaintenanceLogItem[]>> {
  const res = await apiFetch<unknown>(MANAGER_ASSETS_MAINTENANCE_API.LIST, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerAssetsMaintenanceListSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<MaintenanceLogItem[]>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function fetchManagerMaintenanceAssets(): Promise<
  ApiResponse<Array<{ id?: string; name: string; category: string; location: string; status: string }>>
> {
  const res = await apiFetch<unknown>(MANAGER_ASSETS_MAINTENANCE_API.ASSETS_LIST, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerMaintenanceAssetsOptionsSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<Array<{ id?: string; name: string; category: string; location: string; status: string }>>(
      res.requestId,
    );
  }
  return { ...res, data: parsed.data };
}

export async function createManagerAssetsMaintenanceOrder(
  body: {
    assetId: string;
    issue: string;
    scheduledDate?: string;
    vendorName?: string;
    costMinor: number;
  },
  idempotencyKey: string,
): Promise<ApiResponse<MaintenanceLogItem>> {
  const res = await apiFetch<unknown>(MANAGER_ASSETS_MAINTENANCE_API.CREATE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerAssetsMaintenanceItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<MaintenanceLogItem>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function updateManagerAssetsMaintenanceStatus(
  id: string,
  status: string,
  idempotencyKey: string,
): Promise<ApiResponse<MaintenanceLogItem>> {
  const res = await apiFetch<unknown>(MANAGER_ASSETS_MAINTENANCE_API.UPDATE_STATUS(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ status }),
  });
  if (!res.success) return res;
  const parsed = ManagerAssetsMaintenanceItemSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<MaintenanceLogItem>(res.requestId);
  }
  return { ...res, data: parsed.data };
}

export async function deleteManagerAssetsMaintenanceOrder(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ id?: string; deleted?: boolean }>> {
  const res = await apiFetch<unknown>(MANAGER_ASSETS_MAINTENANCE_API.DELETE(id), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (!res.success) return res;
  return { ...res, data: (res.data ?? { deleted: true }) as { id?: string; deleted?: boolean } };
}

export async function exportManagerAssetsMaintenanceReport(): Promise<
  ApiResponse<ManagerAssetsMaintenanceExportCsvResult>
> {
  const res = await apiFetch<unknown>(MANAGER_ASSETS_MAINTENANCE_API.EXPORT_CSV, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerAssetsMaintenanceExportCsvSchema.safeParse(res.data);
  if (!parsed.success) {
    return invalidContractResponse<ManagerAssetsMaintenanceExportCsvResult>(res.requestId);
  }
  return { ...res, data: parsed.data };
}
