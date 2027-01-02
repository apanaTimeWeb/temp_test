// RESPONSIBILITY: API client for manager assets_maintenance with Zod validation and normalized errors.
import { MANAGER_ASSETS_MAINTENANCE_API } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/config/manager_assets_maintenance.url_config';
import {
  MANAGER_MAINTENANCE_ERROR_CODES,
  MANAGER_MAINTENANCE_HTTP_STATUS,
  MANAGER_MAINTENANCE_LIMITS,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/constants/ManagerAssetsMaintenanceConstants';
import {
  ManagerAssetsMaintenanceDeleteSchema,
  ManagerAssetsMaintenanceExportCsvSchema,
  ManagerAssetsMaintenanceItemSchema,
  ManagerAssetsMaintenanceKpisSchema,
  ManagerAssetsMaintenanceListSchema,
  ManagerMaintenanceAssetsOptionsSchema,
  type ManagerAssetsMaintenanceDeleteResult,
  type ManagerAssetsMaintenanceExportCsvResult,
  type ManagerAssetsMaintenanceKpisResult,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/schemas/ManagerAssetsMaintenanceApiSchema';
import type {
  CreateMaintenanceOrderPayload,
  MaintenanceAssetOption,
  MaintenanceLogItem,
  MaintenanceQueryParams,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import { ApiResponseError, apiFetch, type ApiFailure, type ApiResponse } from '@/lib/api';

function buildFailure<T>(errorCode: string, statusCode: number, requestId: string, message = ''): ApiResponse<T> {
  const failure: ApiFailure = { success: false, data: null, message, errorCode, statusCode, requestId };
  return failure;
}

function normalizeThrownError<T>(error: unknown): ApiResponse<T> {
  if (error instanceof ApiResponseError) {
    return buildFailure<T>(
      error.errorCode ?? MANAGER_MAINTENANCE_ERROR_CODES.REQUEST_FAILED,
      error.statusCode ?? 0,
      error.requestId ?? '',
      error.message || '',
    );
  }
  const isAbort = error instanceof Error && error.name === 'AbortError';
  return buildFailure<T>(isAbort ? MANAGER_MAINTENANCE_ERROR_CODES.TIMEOUT : MANAGER_MAINTENANCE_ERROR_CODES.NETWORK_ERROR, 0, '');
}

function buildQuery(params?: MaintenanceQueryParams): string {
  const search = new URLSearchParams();
  if (params?.limit) {
    search.set('limit', String(Math.min(MANAGER_MAINTENANCE_LIMITS.MAX_QUERY_LIMIT, Math.max(1, params.limit))));
  }
  if (params?.page && params.page > 0) search.set('page', String(params.page));
  if (params?.branchId) search.set('branchId', params.branchId);
  if (params?.status) search.set('status', params.status);
  if (params?.priority) search.set('priority', params.priority);
  if (params?.maintenanceType) search.set('maintenanceType', params.maintenanceType);
  if (params?.search?.trim()) search.set('search', params.search.trim());
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchManagerAssetsMaintenanceKpis(branchId?: string): Promise<ApiResponse<ManagerAssetsMaintenanceKpisResult>> {
  try {
    const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    const res = await apiFetch<unknown>(`${MANAGER_ASSETS_MAINTENANCE_API.KPIS}${qs}`, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerAssetsMaintenanceKpisSchema.safeParse(res.data);
    if (!parsed.success) return buildFailure<ManagerAssetsMaintenanceKpisResult>(MANAGER_MAINTENANCE_ERROR_CODES.INVALID_RESPONSE_SCHEMA, MANAGER_MAINTENANCE_HTTP_STATUS.BAD_GATEWAY, res.requestId);
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<ManagerAssetsMaintenanceKpisResult>(error);
  }
}

export async function fetchManagerAssetsMaintenance(params?: MaintenanceQueryParams): Promise<ApiResponse<MaintenanceLogItem[]>> {
  try {
    const res = await apiFetch<unknown>(`${MANAGER_ASSETS_MAINTENANCE_API.LIST}${buildQuery(params)}`, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerAssetsMaintenanceListSchema.safeParse(res.data);
    if (!parsed.success) return buildFailure<MaintenanceLogItem[]>(MANAGER_MAINTENANCE_ERROR_CODES.INVALID_RESPONSE_SCHEMA, MANAGER_MAINTENANCE_HTTP_STATUS.BAD_GATEWAY, res.requestId);
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<MaintenanceLogItem[]>(error);
  }
}

export async function fetchManagerMaintenanceAssets(params?: MaintenanceQueryParams): Promise<ApiResponse<MaintenanceAssetOption[]>> {
  try {
    const res = await apiFetch<unknown>(`${MANAGER_ASSETS_MAINTENANCE_API.ASSETS_LIST}${buildQuery(params)}`, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerMaintenanceAssetsOptionsSchema.safeParse(res.data);
    if (!parsed.success) return buildFailure<MaintenanceAssetOption[]>(MANAGER_MAINTENANCE_ERROR_CODES.INVALID_RESPONSE_SCHEMA, MANAGER_MAINTENANCE_HTTP_STATUS.BAD_GATEWAY, res.requestId);
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<MaintenanceAssetOption[]>(error);
  }
}

export async function createManagerAssetsMaintenanceOrder(
  body: CreateMaintenanceOrderPayload,
  idempotencyKey: string,
): Promise<ApiResponse<MaintenanceLogItem>> {
  try {
    const res = await apiFetch<unknown>(MANAGER_ASSETS_MAINTENANCE_API.CREATE, {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify(body),
    });
    if (!res.success) return res;
    const parsed = ManagerAssetsMaintenanceItemSchema.safeParse(res.data);
    if (!parsed.success) return buildFailure<MaintenanceLogItem>(MANAGER_MAINTENANCE_ERROR_CODES.INVALID_RESPONSE_SCHEMA, MANAGER_MAINTENANCE_HTTP_STATUS.BAD_GATEWAY, res.requestId);
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<MaintenanceLogItem>(error);
  }
}

export async function updateManagerAssetsMaintenanceStatus(
  id: string,
  status: string,
  idempotencyKey: string,
  mode?: string,
  options?: { costMinor?: number; autoPostToExpenses?: boolean; isPettyCashRequest?: boolean },
): Promise<ApiResponse<MaintenanceLogItem>> {
  try {
    const bodyPayload: Record<string, unknown> = { status };
    if (mode) bodyPayload.mode = mode;
    if (typeof options?.costMinor === 'number' && Number.isFinite(options.costMinor) && options.costMinor >= 0) {
      bodyPayload.costMinor = Math.round(options.costMinor);
    }
    if (typeof options?.autoPostToExpenses === 'boolean') {
      bodyPayload.autoPostToExpenses = options.autoPostToExpenses;
    }
    if (typeof options?.isPettyCashRequest === 'boolean') {
      bodyPayload.isPettyCashRequest = options.isPettyCashRequest;
    }
    const res = await apiFetch<unknown>(MANAGER_ASSETS_MAINTENANCE_API.UPDATE_STATUS(id), {
      method: 'PATCH',
      idempotencyKey,
      body: JSON.stringify(bodyPayload),
    });
    if (!res.success) return res;
    const parsed = ManagerAssetsMaintenanceItemSchema.safeParse(res.data);
    if (!parsed.success) return buildFailure<MaintenanceLogItem>(MANAGER_MAINTENANCE_ERROR_CODES.INVALID_RESPONSE_SCHEMA, MANAGER_MAINTENANCE_HTTP_STATUS.BAD_GATEWAY, res.requestId);
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<MaintenanceLogItem>(error);
  }
}

export async function deleteManagerAssetsMaintenanceOrder(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<ManagerAssetsMaintenanceDeleteResult>> {
  try {
    const res = await apiFetch<unknown>(MANAGER_ASSETS_MAINTENANCE_API.DELETE(id), {
      method: 'DELETE',
      idempotencyKey,
    });
    if (!res.success) return res;
    const parsed = ManagerAssetsMaintenanceDeleteSchema.safeParse(res.data ?? { deleted: true });
    if (!parsed.success) return buildFailure<ManagerAssetsMaintenanceDeleteResult>(MANAGER_MAINTENANCE_ERROR_CODES.INVALID_RESPONSE_SCHEMA, MANAGER_MAINTENANCE_HTTP_STATUS.BAD_GATEWAY, res.requestId);
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<ManagerAssetsMaintenanceDeleteResult>(error);
  }
}

export async function exportManagerAssetsMaintenanceReport(
  params?: MaintenanceQueryParams,
): Promise<ApiResponse<ManagerAssetsMaintenanceExportCsvResult>> {
  try {
    const res = await apiFetch<unknown>(`${MANAGER_ASSETS_MAINTENANCE_API.EXPORT_CSV}${buildQuery(params)}`, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerAssetsMaintenanceExportCsvSchema.safeParse(res.data);
    if (!parsed.success) return buildFailure<ManagerAssetsMaintenanceExportCsvResult>(MANAGER_MAINTENANCE_ERROR_CODES.INVALID_RESPONSE_SCHEMA, MANAGER_MAINTENANCE_HTTP_STATUS.BAD_GATEWAY, res.requestId);
    return { ...res, data: parsed.data };
  } catch (error) {
    return normalizeThrownError<ManagerAssetsMaintenanceExportCsvResult>(error);
  }
}
