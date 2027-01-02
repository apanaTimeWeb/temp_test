// RESPONSIBILITY: Map HTTP status codes and API failures to safe 4xx backend messages or localized fallback keys.

import { MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/constants/ManagerAttendanceQrScannerConstants';
import type { ManagerAttendanceQrScannerErrorKey } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';

export class QrScannerRequestError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly rawMessage: string;

  constructor(statusCode: number, errorCode: string, rawMessage = '') {
    super(rawMessage || errorCode);
    this.name = 'QrScannerRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.rawMessage = rawMessage;
  }
}

export function resolveQrScannerErrorKey(
  statusCode?: number,
  fallback: ManagerAttendanceQrScannerErrorKey = 'SCAN_FAILED',
  errorCode?: string,
): ManagerAttendanceQrScannerErrorKey {
  const code = (errorCode ?? '').toUpperCase();
  if (statusCode === MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.UNAUTHORIZED || code === 'UNAUTHORIZED') {
    return 'UNAUTHORIZED';
  }
  if (
    statusCode === MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.FORBIDDEN ||
    code === 'FORBIDDEN' ||
    code === 'ATTENDANCE.QR_SCAN.FORBIDDEN'
  ) {
    return 'FORBIDDEN';
  }
  if (
    statusCode === MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.NOT_FOUND ||
    code === 'NOT_FOUND' ||
    code === 'ATTENDANCE.QR_SCAN.NOT_FOUND'
  ) {
    return 'NOT_FOUND';
  }
  if (
    statusCode === MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.CONFLICT ||
    code === 'CONFLICT' ||
    code === 'ATTENDANCE.QR_SCAN.CONFLICT' ||
    code === 'IDEMPOTENCY.KEY_CONFLICT' ||
    code === 'IDEMPOTENCY.REQUEST_IN_PROGRESS'
  ) {
    return 'CONFLICT';
  }
  if (statusCode === MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.TOO_MANY_REQUESTS || code === 'RATE_LIMITED') {
    return 'RATE_LIMITED';
  }
  if (
    code === 'ATTENDANCE.QR_SCAN.DATABASE_UNAVAILABLE' ||
    code === 'ATTENDANCE.QR_SCAN.TRANSACTION_FAILED' ||
    (typeof statusCode === 'number' && statusCode >= MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.INTERNAL_SERVER_ERROR)
  ) {
    return 'SERVER_ERROR';
  }
  if (
    statusCode === MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.BAD_REQUEST ||
    code === 'ATTENDANCE.QR_SCAN.VALIDATION_FAILED' ||
    code === 'IDEMPOTENCY.KEY_REQUIRED' ||
    code === 'INVALID_RESPONSE_SCHEMA'
  ) {
    return fallback;
  }
  return fallback;
}

export function resolveQrScannerErrorMessage(
  error: unknown,
  tErrors: (key: ManagerAttendanceQrScannerErrorKey) => string,
  fallbackKey: ManagerAttendanceQrScannerErrorKey = 'SCAN_FAILED',
): string {
  if (error instanceof QrScannerRequestError) {
    const key = resolveQrScannerErrorKey(error.statusCode, fallbackKey, error.errorCode);
    const fallback = tErrors(key);
    const code = error.errorCode.toUpperCase();
    if (
      code === 'INVALID_RESPONSE_SCHEMA' ||
      code === 'NETWORK_ERROR' ||
      code === 'TIMEOUT' ||
      code === 'ATTENDANCE.QR_SCAN.DATABASE_UNAVAILABLE' ||
      code === 'ATTENDANCE.QR_SCAN.TRANSACTION_FAILED' ||
      error.rawMessage.startsWith('[EARLY_SHIFT') ||
      error.statusCode === MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.UNAUTHORIZED ||
      error.statusCode < MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.BAD_REQUEST ||
      error.statusCode >= MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.INTERNAL_SERVER_ERROR
    ) {
      return fallback;
    }
    return resolveSafeApiErrorMessage(error.rawMessage, error.statusCode, fallback);
  }
  return tErrors(fallbackKey);
}
