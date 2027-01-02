// RESPONSIBILITY: Module-local API client wrapping @/lib/api with Zod boundary validation and safe ApiResponse handling.
// DATA FLOW: TanStack Query hooks -> this client -> apiFetch -> backend /api/v1/manager/assets/register.

import { MANAGER_ASSETS_REGISTER_API } from '@/app/frontend_manager/manager_accounts_assets/assets_register/config/manager_assets_register.url_config';
import {
  MANAGER_ASSETS_REGISTER_HTTP_STATUS,
  MANAGER_ASSETS_REGISTER_LIMITS,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/constants/ManagerAssetsRegisterConstants';
import {
  ManagerAssetsRegisterDeleteSchema,
  ManagerAssetsRegisterExportCsvSchema,
  ManagerAssetsRegisterItemSchema,
  ManagerAssetsRegisterKpisSchema,
  ManagerAssetsRegisterListSchema,
  type ManagerAssetsRegisterDeleteResult,
  type ManagerAssetsRegisterExportCsvResult,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/schemas/ManagerAssetsRegisterApiSchema';
import type {
  ManagerAssetsRegisterAsset,
  ManagerAssetsRegisterKpis,
  ManagerAssetsRegisterQueryParams,
  ManagerAssetsRegisterUpdatePayload,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { apiFetch } from '@/lib/api';
import { ApiResponseError, type ApiFailure, type ApiResponse } from '@/lib/apiSchema';

function buildQueryString(params?: ManagerAssetsRegisterQueryParams): string {
  if (!params) return '';
  const sp = new URLSearchParams();
  if (params.branchId) sp.set('branchId', params.branchId);
  if (params.status && params.status !== 'all') sp.set('status', params.status);
  if (params.category && params.category !== 'all') sp.set('category', params.category);
  if (params.search?.trim()) sp.set('search', params.search.trim());
  if (typeof params.page === 'number' && params.page >= 1) sp.set('page', String(params.page));
  if (typeof params.limit === 'number' && params.limit >= 1) {
    sp.set('limit', String(Math.min(MANAGER_ASSETS_REGISTER_LIMITS.PAGE_LIMIT_MAX, params.limit)));
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'INVALID_RESPONSE_SCHEMA',
    requestId,
    statusCode: MANAGER_ASSETS_REGISTER_HTTP_STATUS.BAD_GATEWAY,
    errorCode: 'INVALID_RESPONSE_SCHEMA',
  };
}

function normalizeThrownError<T>(err: unknown): ApiResponse<T> {
  if (err instanceof ApiResponseError) {
    const failure: ApiFailure = {
      success: false,
      data: null,
      message: err.message || '',
      errorCode: err.errorCode ?? 'API_ERROR',
      statusCode: err.statusCode ?? MANAGER_ASSETS_REGISTER_HTTP_STATUS.INTERNAL_SERVER_ERROR,
      requestId: err.requestId ?? '',
      ...(err.validationErrors ? { validationErrors: err.validationErrors } : {}),
    };
    return failure;
  }
  return {
    success: false,
    data: null,
    message: 'NETWORK_ERROR',
    errorCode: 'NETWORK_ERROR',
    statusCode: MANAGER_ASSETS_REGISTER_HTTP_STATUS.SERVICE_UNAVAILABLE,
    requestId: '',
  };
}

export async function fetchManagerAssetsRegister(
  params?: ManagerAssetsRegisterQueryParams,
): Promise<ApiResponse<ManagerAssetsRegisterAsset[]>> {
  try {
    const url = `${MANAGER_ASSETS_REGISTER_API.LIST}${buildQueryString(params)}`;
    const res = await apiFetch<unknown>(url, { method: 'GET' });
    if (!res.success) return res;

    const parsed = ManagerAssetsRegisterListSchema.safeParse(res.data);
    if (!parsed.success) return invalidContractResponse<ManagerAssetsRegisterAsset[]>(res.requestId);

    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<ManagerAssetsRegisterAsset[]>(err);
  }
}

export async function createManagerAsset(
  body: {
    branchId?: string;
    name: string;
    category: string;
    locationWithinBranch?: string;
    purchaseDate?: string;
    warrantyExpiryDate?: string;
    purchaseCostMinor: number;
    currency?: string;
    status?: string;
    vendorName?: string;
    serialNumber?: string;
    notes?: string;
  },
  idempotencyKey: string,
): Promise<ApiResponse<ManagerAssetsRegisterAsset>> {
  try {
    const res = await apiFetch<unknown>(MANAGER_ASSETS_REGISTER_API.CREATE, {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify(body),
    });
    if (!res.success) return res;

    const parsed = ManagerAssetsRegisterItemSchema.safeParse(res.data);
    if (!parsed.success) return invalidContractResponse<ManagerAssetsRegisterAsset>(res.requestId);

    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<ManagerAssetsRegisterAsset>(err);
  }
}

export async function fetchManagerAssetsRegisterKpis(
  branchId?: string,
): Promise<ApiResponse<ManagerAssetsRegisterKpis>> {
  try {
    const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    const res = await apiFetch<unknown>(`${MANAGER_ASSETS_REGISTER_API.KPIS}${qs}`, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerAssetsRegisterKpisSchema.safeParse(res.data);
    if (!parsed.success) return invalidContractResponse<ManagerAssetsRegisterKpis>(res.requestId);
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<ManagerAssetsRegisterKpis>(err);
  }
}

export async function updateManagerAsset(
  id: string,
  patch: ManagerAssetsRegisterUpdatePayload,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerAssetsRegisterAsset>> {
  try {
    const res = await apiFetch<unknown>(MANAGER_ASSETS_REGISTER_API.UPDATE(id), {
      method: 'PATCH',
      idempotencyKey,
      body: JSON.stringify(patch),
    });
    if (!res.success) return res;
    const parsed = ManagerAssetsRegisterItemSchema.safeParse(res.data);
    if (!parsed.success) return invalidContractResponse<ManagerAssetsRegisterAsset>(res.requestId);
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<ManagerAssetsRegisterAsset>(err);
  }
}

export async function updateManagerAssetStatus(
  id: string,
  status: string,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerAssetsRegisterAsset>> {
  return updateManagerAsset(id, { status }, idempotencyKey);
}

export async function deleteManagerAsset(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerAssetsRegisterDeleteResult>> {
  try {
    const res = await apiFetch<unknown>(MANAGER_ASSETS_REGISTER_API.DELETE(id), {
      method: 'DELETE',
      idempotencyKey,
    });
    if (!res.success) return res;

    const parsed = ManagerAssetsRegisterDeleteSchema.safeParse(res.data);
    if (!parsed.success) {
      return invalidContractResponse<ManagerAssetsRegisterDeleteResult>(res.requestId);
    }

    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<ManagerAssetsRegisterDeleteResult>(err);
  }
}

export async function exportManagerAssetsRegisterReport(
  params?: ManagerAssetsRegisterQueryParams,
): Promise<ApiResponse<ManagerAssetsRegisterExportCsvResult>> {
  try {
    const url = `${MANAGER_ASSETS_REGISTER_API.EXPORT_CSV}${buildQueryString(params)}`;
    const res = await apiFetch<unknown>(url, { method: 'GET' });
    if (!res.success) return res;

    const parsed = ManagerAssetsRegisterExportCsvSchema.safeParse(res.data);
    if (!parsed.success) {
      return invalidContractResponse<ManagerAssetsRegisterExportCsvResult>(res.requestId);
    }

    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<ManagerAssetsRegisterExportCsvResult>(err);
  }
}
