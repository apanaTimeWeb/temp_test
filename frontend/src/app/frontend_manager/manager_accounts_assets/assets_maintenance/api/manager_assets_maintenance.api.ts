import { MANAGER_ASSETS_MAINTENANCE_API } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/config/manager_assets_maintenance.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerAssetsMaintenance() {
  return apiFetch<unknown>(MANAGER_ASSETS_MAINTENANCE_API.LIST, { method: 'GET' });
}

export async function fetchManagerMaintenanceAssets() {
  return apiFetch<unknown>(MANAGER_ASSETS_MAINTENANCE_API.ASSETS_LIST, { method: 'GET' });
}

export async function createManagerAssetsMaintenanceOrder(
  body: {
    assetId: string;
    issue: string;
    scheduledDate?: string;
    vendorName?: string;
    costMinor: number;
  },
  idempotencyKey?: string,
) {
  return apiFetch<Record<string, unknown>>(MANAGER_ASSETS_MAINTENANCE_API.CREATE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function updateManagerAssetsMaintenanceStatus(
  id: string,
  status: string,
  idempotencyKey?: string,
) {
  return apiFetch<unknown>(MANAGER_ASSETS_MAINTENANCE_API.UPDATE_STATUS(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({ status }),
  });
}
