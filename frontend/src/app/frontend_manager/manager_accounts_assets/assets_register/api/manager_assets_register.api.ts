import { MANAGER_ASSETS_REGISTER_API } from '@/app/frontend_manager/manager_accounts_assets/assets_register/config/manager_assets_register.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerAssetsRegister() {
  return apiFetch<unknown>(MANAGER_ASSETS_REGISTER_API.LIST, { method: 'GET' });
}

export async function createManagerAsset(
  body: {
    branchId: string;
    name: string;
    category: string;
    locationWithinBranch?: string;
    purchaseDate?: string;
    purchaseCostMinor: number;
  },
  idempotencyKey?: string,
) {
  return apiFetch<Record<string, unknown>>(MANAGER_ASSETS_REGISTER_API.CREATE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function updateManagerAssetStatus(
  id: string,
  status: string,
  idempotencyKey?: string,
) {
  return apiFetch<unknown>(MANAGER_ASSETS_REGISTER_API.UPDATE(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({ status }),
  });
}

export async function deleteManagerAsset(id: string, idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_ASSETS_REGISTER_API.DELETE(id), {
    method: 'DELETE',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
}
