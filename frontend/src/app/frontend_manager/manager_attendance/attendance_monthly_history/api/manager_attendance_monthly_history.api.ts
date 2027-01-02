// RESPONSIBILITY: Typed API client for manager monthly attendance history (GET list and GET export-csv).

import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_API } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/config/manager_attendance_monthly_history.url_config';
import {
  MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS,
  MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS,
  MANAGER_ATTENDANCE_MONTHLY_HISTORY_MONTH_REGEX,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants';
import {
  ManagerAttendanceMonthlyHistoryCsvExportSchema,
  ManagerAttendanceMonthlyHistoryListSchema,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/schemas/ManagerAttendanceMonthlyHistoryApiSchema';
import type {
  ManagerAttendanceMonthlyHistoryCsvExport,
  ManagerAttendanceMonthlyHistoryQueryParams,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'INVALID_RESPONSE_SCHEMA',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS.BAD_GATEWAY,
    requestId,
  };
}

function normalizeThrownError<T>(err: unknown): ApiResponse<T> {
  if (err instanceof ApiResponseError) {
    return {
      success: false,
      data: null,
      message: err.message || err.errorCode || 'REQUEST_FAILED',
      errorCode: err.errorCode ?? 'REQUEST_FAILED',
      statusCode: err.statusCode ?? MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS.INTERNAL_SERVER_ERROR,
      requestId: err.requestId ?? '',
      validationErrors: err.validationErrors,
    };
  }
  return {
    success: false,
    data: null,
    message: 'NETWORK_ERROR',
    errorCode: 'NETWORK_ERROR',
    statusCode: MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    requestId: '',
  };
}

export function buildMonthlyHistoryQueryString(
  input?: string | ManagerAttendanceMonthlyHistoryQueryParams,
): string {
  const params: ManagerAttendanceMonthlyHistoryQueryParams =
    typeof input === 'string' ? { month: input } : input ?? {};
  const qs = new URLSearchParams();

  if (params.month && MANAGER_ATTENDANCE_MONTHLY_HISTORY_MONTH_REGEX.test(params.month.trim())) {
    qs.set('month', params.month.trim());
  }
  if (params.startDate && params.endDate) {
    qs.set('startDate', params.startDate.trim());
    qs.set('endDate', params.endDate.trim());
  }
  if (params.branchId?.trim()) {
    qs.set('branchId', params.branchId.trim());
  }
  if (params.memberId?.trim()) {
    qs.set('memberId', params.memberId.trim());
  }
  if (params.smartId?.trim()) {
    qs.set('smartId', params.smartId.trim().slice(0, MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.SMART_ID_MAX));
  }
  if (typeof params.page === 'number' && Number.isFinite(params.page) && params.page >= 1) {
    qs.set('page', String(Math.floor(params.page)));
  }
  if (typeof params.limit === 'number' && Number.isFinite(params.limit) && params.limit >= 1) {
    const clamped = Math.min(MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.PAGE_LIMIT_MAX, Math.floor(params.limit));
    qs.set('limit', String(clamped));
  }

  const encoded = qs.toString();
  return encoded ? `?${encoded}` : '';
}

export async function fetchManagerAttendanceMonthlyHistory(
  input?: string | ManagerAttendanceMonthlyHistoryQueryParams,
) {
  try {
    const qs = buildMonthlyHistoryQueryString(input);
    const res = await apiFetch<unknown>(`${MANAGER_ATTENDANCE_MONTHLY_HISTORY_API.LIST}${qs}`, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerAttendanceMonthlyHistoryListSchema.safeParse(res.data);
    if (!parsed.success) return invalidContractResponse(res.requestId);
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError(err);
  }
}

export async function exportManagerAttendanceMonthlyHistoryCsv(
  input?: string | ManagerAttendanceMonthlyHistoryQueryParams,
): Promise<ApiResponse<ManagerAttendanceMonthlyHistoryCsvExport>> {
  try {
    const qs = buildMonthlyHistoryQueryString(input);
    const res = await apiFetch<unknown>(`${MANAGER_ATTENDANCE_MONTHLY_HISTORY_API.EXPORT_CSV}${qs}`, {
      method: 'GET',
    });
    if (!res.success) return res;
    const parsed = ManagerAttendanceMonthlyHistoryCsvExportSchema.safeParse(res.data);
    if (!parsed.success) return invalidContractResponse<ManagerAttendanceMonthlyHistoryCsvExport>(res.requestId);
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<ManagerAttendanceMonthlyHistoryCsvExport>(err);
  }
}

export async function fetchAllMonthlyHistoryPages(
  input?: Omit<ManagerAttendanceMonthlyHistoryQueryParams, 'page' | 'limit'>,
): Promise<{ success: true; data: unknown[] } | ApiResponse<never>> {
  const combined: unknown[] = [];
  for (let page = 1; page <= MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.MAX_PAGES; page += 1) {
    const res = await fetchManagerAttendanceMonthlyHistory({
      ...input,
      page,
      limit: MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.PAGE_LIMIT_MAX,
    });
    if (!res.success) return res as ApiResponse<never>;
    const batch = Array.isArray(res.data)
      ? res.data
      : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
        ? (res.data as { items: unknown[] }).items
        : [];
    combined.push(...batch);
    const meta = (res.meta ?? {}) as { total?: number; totalPages?: number };
    if (batch.length < MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.PAGE_LIMIT_MAX) break;
    if (typeof meta.total === 'number' && combined.length >= meta.total) break;
    if (typeof meta.totalPages === 'number' && page >= meta.totalPages) break;
  }
  return { success: true, data: combined };
}
