// RESPONSIBILITY: Typed API client for manager QR attendance scanner (/recent, /scan, /verify) with Zod & error normalization.

import { MANAGER_ATTENDANCE_QR_SCANNER_API } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/config/manager_attendance_qr_scanner.url_config';
import {
  MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS,
  MANAGER_ATTENDANCE_QR_SCANNER_LIMITS,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/constants/ManagerAttendanceQrScannerConstants';
import {
  ManagerAttendanceQrRecentScansResponseSchema,
  ManagerAttendanceQrScanResponseSchema,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/schemas/ManagerAttendanceQrScannerApiSchema';
import type {
  ManagerAttendanceQrRecentQueryParams,
  ManagerAttendanceQrScanPayload,
  QrRecentScanLog,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';
import { QrScannerRequestError } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrScannerErrorHelpers';
import { mapQrScanToRecentLog } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrScannerHelpers';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'INVALID_RESPONSE_SCHEMA',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.BAD_GATEWAY,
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
      statusCode: err.statusCode ?? MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.INTERNAL_SERVER_ERROR,
      requestId: err.requestId ?? '',
      validationErrors: err.validationErrors,
    };
  }
  return {
    success: false,
    data: null,
    message: 'NETWORK_ERROR',
    errorCode: 'NETWORK_ERROR',
    statusCode: MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    requestId: '',
  };
}

export function buildRecentScansQueryString(
  input?: string | ManagerAttendanceQrRecentQueryParams,
): string {
  const opts: ManagerAttendanceQrRecentQueryParams =
    typeof input === 'string' ? { branchId: input } : input ?? {};
  const rawLimit = opts.limit ?? MANAGER_ATTENDANCE_QR_SCANNER_LIMITS.RECENT_LIMIT_DEFAULT;
  const clampedLimit = Math.max(
    1,
    Math.min(MANAGER_ATTENDANCE_QR_SCANNER_LIMITS.RECENT_LIMIT_MAX, Math.floor(rawLimit)),
  );
  const params = new URLSearchParams({ limit: String(clampedLimit) });
  if (opts.branchId?.trim()) params.set('branchId', opts.branchId.trim());
  if (typeof opts.page === 'number' && Number.isFinite(opts.page) && opts.page >= 1) {
    params.set('page', String(Math.floor(opts.page)));
  }
  return params.toString();
}

export async function fetchManagerQrRecentScans(
  input?: string | ManagerAttendanceQrRecentQueryParams,
): Promise<QrRecentScanLog[]> {
  try {
    const qs = buildRecentScansQueryString(input);
    const res = await apiFetch<unknown>(`${MANAGER_ATTENDANCE_QR_SCANNER_API.RECENT}?${qs}`);
    if (!res.success) {
      throw new QrScannerRequestError(
        res.statusCode ?? MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.INTERNAL_SERVER_ERROR,
        res.errorCode || 'RECENT_LOAD_FAILED',
        res.message || '',
      );
    }
    const parsed = ManagerAttendanceQrRecentScansResponseSchema.safeParse(res.data ?? []);
    if (!parsed.success) {
      throw new QrScannerRequestError(
        MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.BAD_GATEWAY,
        'INVALID_RESPONSE_SCHEMA',
      );
    }
    return parsed.data.map((row) => mapQrScanToRecentLog(row));
  } catch (err) {
    if (err instanceof QrScannerRequestError) throw err;
    const normalized = normalizeThrownError(err);
    throw new QrScannerRequestError(
      normalized.success ? MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.INTERNAL_SERVER_ERROR : normalized.statusCode,
      normalized.success ? 'RECENT_LOAD_FAILED' : normalized.errorCode,
      normalized.success ? '' : normalized.message || '',
    );
  }
}

async function postQrEndpoint(
  endpoint: string,
  body: ManagerAttendanceQrScanPayload,
  idempotencyKey: string,
): Promise<ApiResponse<Record<string, unknown>>> {
  try {
    const res = await apiFetch<unknown>(endpoint, {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify(body),
    });
    if (!res.success) return res;
    const parsed = ManagerAttendanceQrScanResponseSchema.safeParse(res.data ?? {});
    if (!parsed.success) return invalidContractResponse<Record<string, unknown>>(res.requestId);
    return { ...res, data: parsed.data as Record<string, unknown> };
  } catch (err) {
    return normalizeThrownError<Record<string, unknown>>(err);
  }
}

export function scanManagerAttendanceQr(
  body: ManagerAttendanceQrScanPayload,
  idempotencyKey: string,
): Promise<ApiResponse<Record<string, unknown>>> {
  return postQrEndpoint(MANAGER_ATTENDANCE_QR_SCANNER_API.SCAN, body, idempotencyKey);
}

export function verifyManagerAttendanceQr(
  body: ManagerAttendanceQrScanPayload,
  idempotencyKey: string,
): Promise<ApiResponse<Record<string, unknown>>> {
  return postQrEndpoint(MANAGER_ATTENDANCE_QR_SCANNER_API.VERIFY, body, idempotencyKey);
}
