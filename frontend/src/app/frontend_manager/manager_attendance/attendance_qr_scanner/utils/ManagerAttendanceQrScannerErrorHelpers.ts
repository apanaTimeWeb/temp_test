// RESPONSIBILITY: Map HTTP status codes and API failures to safe localized message keys (never exposing raw backend text).

import { MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/constants/ManagerAttendanceQrScannerConstants';
import type { ManagerAttendanceQrScannerErrorKey } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';

export class QrScannerRequestError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly rawMessage: string;

  constructor(statusCode: number, errorCode: string, rawMessage = '') {
    super(errorCode);
    this.name = 'QrScannerRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.rawMessage = rawMessage;
  }
}

export function resolveQrScannerErrorKey(
  statusCode?: number,
  fallback: ManagerAttendanceQrScannerErrorKey = 'SCAN_FAILED',
): ManagerAttendanceQrScannerErrorKey {
  if (statusCode === MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.UNAUTHORIZED) return 'UNAUTHORIZED';
  if (statusCode === MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.FORBIDDEN) return 'FORBIDDEN';
  if (statusCode === MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.NOT_FOUND) return 'NOT_FOUND';
  if (statusCode === MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.CONFLICT) return 'CONFLICT';
  if (statusCode === MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.TOO_MANY_REQUESTS) return 'RATE_LIMITED';
  if (
    typeof statusCode === 'number' &&
    statusCode >= MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.INTERNAL_SERVER_ERROR
  ) {
    return 'SERVER_ERROR';
  }
  return fallback;
}
