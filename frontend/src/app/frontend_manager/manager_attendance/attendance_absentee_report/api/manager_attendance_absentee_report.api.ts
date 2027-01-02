// RESPONSIBILITY: Module-local API client wrapping @/lib/api with Zod boundary validation and safe ApiResponse handling.
// DATA FLOW: Hooks -> this client -> apiFetch -> /api/v1/manager/attendance/absentee-report.

import { MANAGER_ATTENDANCE_ABSENTEE_REPORT_API } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/config/manager_attendance_absentee_report.url_config';
import {
  MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS,
  MANAGER_ATTENDANCE_ABSENTEE_LIMITS,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/constants/ManagerAttendanceAbsenteeReportConstants';
import {
  ManagerAttendanceAbsenteeExportCsvSchema,
  ManagerAttendanceAbsenteeListSchema,
  ManagerAttendanceAbsenteeMutationResponseSchema,
  type ManagerAttendanceAbsenteeExportCsvResult,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/schemas/ManagerAttendanceAbsenteeReportApiSchema';
import type { ManagerAttendanceAbsenteeReportQueryParams } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import { apiFetch } from '@/lib/api';
import { ApiResponseError, type ApiFailure, type ApiResponse } from '@/lib/apiSchema';

function buildQueryString(params?: ManagerAttendanceAbsenteeReportQueryParams): string {
  if (!params) return '';
  const sp = new URLSearchParams();
  if (params.branchId) sp.set('branchId', params.branchId);
  if (typeof params.minDays === 'number' && Number.isFinite(params.minDays)) {
    const clamped = Math.min(
      MANAGER_ATTENDANCE_ABSENTEE_LIMITS.MIN_DAYS_MAX,
      Math.max(MANAGER_ATTENDANCE_ABSENTEE_LIMITS.MIN_DAYS_MIN, Math.round(params.minDays)),
    );
    sp.set('minDays', String(clamped));
  }
  if (params.shift && params.shift !== 'All') sp.set('shift', params.shift.trim());
  if (params.alertStatus && params.alertStatus !== 'all') sp.set('alertStatus', params.alertStatus);
  if (params.leaveStatus && params.leaveStatus !== 'all') sp.set('leaveStatus', params.leaveStatus);
  if (params.timeHorizon && params.timeHorizon !== 'all') sp.set('timeHorizon', params.timeHorizon);
  if (params.fromDate) sp.set('fromDate', params.fromDate);
  if (params.toDate) sp.set('toDate', params.toDate);
  if (params.search?.trim()) sp.set('search', params.search.trim().slice(0, 100));
  if (typeof params.page === 'number' && params.page >= 1) sp.set('page', String(params.page));
  if (typeof params.limit === 'number' && params.limit >= 1) {
    sp.set('limit', String(Math.min(MANAGER_ATTENDANCE_ABSENTEE_LIMITS.PAGE_LIMIT_MAX, params.limit)));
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
    statusCode: MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS.BAD_GATEWAY,
    requestId,
  };
}

function normalizeThrownError<T>(err: unknown): ApiResponse<T> {
  if (err instanceof ApiResponseError) {
    const failure: ApiFailure = {
      success: false,
      data: null,
      message: err.message || err.errorCode || 'API_ERROR',
      errorCode: err.errorCode ?? 'API_ERROR',
      statusCode: err.statusCode ?? MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS.INTERNAL_SERVER_ERROR,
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
    statusCode: MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS.SERVICE_UNAVAILABLE,
    requestId: '',
  };
}

export async function fetchManagerAbsenteeReport(
  params?: ManagerAttendanceAbsenteeReportQueryParams,
): Promise<ApiResponse<unknown>> {
  try {
    const url = `${MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.LIST}${buildQueryString(params)}`;
    const res = await apiFetch<unknown>(url, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerAttendanceAbsenteeListSchema.safeParse(res.data);
    if (!parsed.success) return invalidContractResponse(res.requestId);
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError(err);
  }
}

export async function notifyManagerAbsenteeParent(
  id: string,
  idempotencyKey: string,
  message?: string,
): Promise<ApiResponse<unknown>> {
  try {
    const payload = message ? { message: message.slice(0, MANAGER_ATTENDANCE_ABSENTEE_LIMITS.NOTIFY_MESSAGE_MAX) } : {};
    const res = await apiFetch<unknown>(MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.NOTIFY_PARENT(id), {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify(payload),
    });
    if (!res.success) return res;
    const parsed = ManagerAttendanceAbsenteeMutationResponseSchema.safeParse(res.data ?? {});
    if (!parsed.success) return invalidContractResponse(res.requestId);
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError(err);
  }
}

export async function sendManagerAbsenteeAlerts(
  idempotencyKey: string,
  params?: ManagerAttendanceAbsenteeReportQueryParams,
): Promise<ApiResponse<unknown>> {
  try {
    const url = `${MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.SEND_ALERTS}${buildQueryString(params)}`;
    const res = await apiFetch<unknown>(url, {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify({}),
    });
    if (!res.success) return res;
    const parsed = ManagerAttendanceAbsenteeMutationResponseSchema.safeParse(res.data ?? {});
    if (!parsed.success) return invalidContractResponse(res.requestId);
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError(err);
  }
}

export async function setManagerAbsenteeExcusedLeave(
  id: string,
  body: { excused: boolean; leaveReason?: string; leaveDuration?: string },
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  try {
    const res = await apiFetch<unknown>(MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.EXCUSED_LEAVE(id), {
      method: 'PATCH',
      idempotencyKey,
      body: JSON.stringify(body),
    });
    if (!res.success) return res;
    const parsed = ManagerAttendanceAbsenteeMutationResponseSchema.safeParse(res.data ?? {});
    if (!parsed.success) return invalidContractResponse(res.requestId);
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError(err);
  }
}

export async function exportManagerAbsenteeReportCsv(
  params?: ManagerAttendanceAbsenteeReportQueryParams,
): Promise<ApiResponse<ManagerAttendanceAbsenteeExportCsvResult>> {
  try {
    const url = `${MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.EXPORT_CSV}${buildQueryString(params)}`;
    const res = await apiFetch<unknown>(url, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerAttendanceAbsenteeExportCsvSchema.safeParse(res.data);
    if (!parsed.success) {
      return invalidContractResponse<ManagerAttendanceAbsenteeExportCsvResult>(res.requestId);
    }
    return { ...res, data: parsed.data };
  } catch (err) {
    return normalizeThrownError<ManagerAttendanceAbsenteeExportCsvResult>(err);
  }
}

export async function fetchAllAbsenteeReportPages(
  params?: Omit<ManagerAttendanceAbsenteeReportQueryParams, 'page' | 'limit'>,
): Promise<{ success: true; data: unknown[] } | ApiFailure> {
  const combined: unknown[] = [];
  for (let page = 1; page <= MANAGER_ATTENDANCE_ABSENTEE_LIMITS.MAX_PAGES; page += 1) {
    const res = await fetchManagerAbsenteeReport({
      ...params,
      page,
      limit: MANAGER_ATTENDANCE_ABSENTEE_LIMITS.PAGE_LIMIT_MAX,
    });
    if (!res.success) return res;
    const batch = Array.isArray(res.data)
      ? res.data
      : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
        ? (res.data as { items: unknown[] }).items
        : [];
    combined.push(...batch);
    const meta = (res.meta ?? {}) as { total?: number; totalPages?: number };
    if (batch.length < MANAGER_ATTENDANCE_ABSENTEE_LIMITS.PAGE_LIMIT_MAX) break;
    if (typeof meta.total === 'number' && combined.length >= meta.total) break;
    if (typeof meta.totalPages === 'number' && page >= meta.totalPages) break;
  }
  return { success: true, data: combined };
}
