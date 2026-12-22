// RESPONSIBILITY: Module-local API client wrapping @/lib/api with Zod boundary validation and safe ApiResponse handling.
// DATA FLOW: Hooks -> this client -> apiFetch -> /api/v1/manager/attendance/daily.

import { MANAGER_ATTENDANCE_DAILY_API } from '@/app/frontend_manager/manager_attendance/attendance_daily/config/manager_attendance_daily.url_config';
import {
  MANAGER_ATTENDANCE_DAILY_HTTP_STATUS,
  MANAGER_ATTENDANCE_DAILY_LIMITS,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/constants/ManagerAttendanceDailyConstants';
import {
  ManagerAttendanceDailyBulkMarkResponseSchema,
  ManagerAttendanceDailyExportCsvSchema,
  ManagerAttendanceDailyListApiSchema,
  ManagerAttendanceDailyRecordItemSchema,
  type ManagerAttendanceDailyExportCsvResult,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/schemas/ManagerAttendanceDailyApiSchema';
import type { ManagerAttendanceDailyQueryParams } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import { apiFetch } from '@/lib/api';
import { ApiResponseError, type ApiFailure, type ApiResponse } from '@/lib/apiSchema';

function buildQueryString(params?: ManagerAttendanceDailyQueryParams): string {
  if (!params) return '';
  const sp = new URLSearchParams();
  if (params.date) sp.set('date', params.date);
  if (params.branchId) sp.set('branchId', params.branchId);
  if (params.shiftId) sp.set('shiftId', params.shiftId);
  if (params.status) sp.set('status', params.status);
  if (typeof params.page === 'number' && params.page >= 1) sp.set('page', String(params.page));
  if (typeof params.limit === 'number' && params.limit >= 1) {
    sp.set('limit', String(Math.min(MANAGER_ATTENDANCE_DAILY_LIMITS.PAGE_LIMIT_MAX, params.limit)));
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'INVALID_RESPONSE_SCHEMA',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: MANAGER_ATTENDANCE_DAILY_HTTP_STATUS.BAD_GATEWAY,
    requestId,
  };
}

function normalizeThrownError<T>(err: unknown): ApiResponse<T> {
  if (err instanceof ApiResponseError) {
    const failure: ApiFailure = {
      success: false,
      data: null,
      message: err.message,
      errorCode: err.errorCode ?? 'API_ERROR',
      statusCode: err.statusCode ?? MANAGER_ATTENDANCE_DAILY_HTTP_STATUS.INTERNAL_SERVER_ERROR,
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
    statusCode: MANAGER_ATTENDANCE_DAILY_HTTP_STATUS.SERVICE_UNAVAILABLE,
    requestId: '',
  };
}

export async function fetchManagerDailyAttendance(
  date: string,
  extra?: Omit<ManagerAttendanceDailyQueryParams, 'date'>,
): Promise<ApiResponse<unknown>> {
  try {
    const url = `${MANAGER_ATTENDANCE_DAILY_API.LIST}${buildQueryString({ ...extra, date })}`;
    const res = await apiFetch<unknown>(url, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerAttendanceDailyListApiSchema.safeParse(res.data);
    if (!parsed.success) return invalidContractResponse(res.requestId);
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError(err);
  }
}

export async function markManagerDailyAttendance(
  record: {
    memberId: string;
    date?: string;
    status: string;
    inTime?: string;
    outTime?: string;
    isOverstay?: boolean;
  },
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  try {
    const res = await apiFetch<unknown>(MANAGER_ATTENDANCE_DAILY_API.MARK, {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify(record),
    });
    if (!res.success) return res;
    const parsed = ManagerAttendanceDailyRecordItemSchema.safeParse(res.data ?? {});
    if (!parsed.success) return invalidContractResponse(res.requestId);
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError(err);
  }
}

export async function bulkMarkManagerDailyAttendance(
  records: unknown[],
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  try {
    const res = await apiFetch<unknown>(MANAGER_ATTENDANCE_DAILY_API.BULK_MARK, {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify({ records }),
    });
    if (!res.success) return res;
    const parsed = ManagerAttendanceDailyBulkMarkResponseSchema.safeParse(res.data ?? {});
    if (!parsed.success) return invalidContractResponse(res.requestId);
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError(err);
  }
}

export async function exportManagerDailyAttendanceCsv(
  params?: ManagerAttendanceDailyQueryParams,
): Promise<ApiResponse<ManagerAttendanceDailyExportCsvResult>> {
  try {
    const url = `${MANAGER_ATTENDANCE_DAILY_API.EXPORT_CSV}${buildQueryString(params)}`;
    const res = await apiFetch<unknown>(url, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerAttendanceDailyExportCsvSchema.safeParse(res.data);
    if (!parsed.success) {
      return invalidContractResponse<ManagerAttendanceDailyExportCsvResult>(res.requestId);
    }
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<ManagerAttendanceDailyExportCsvResult>(err);
  }
}
