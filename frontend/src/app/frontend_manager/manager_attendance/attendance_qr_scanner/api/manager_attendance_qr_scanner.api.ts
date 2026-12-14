import { MANAGER_ATTENDANCE_QR_SCANNER_API } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/config/manager_attendance_qr_scanner.url_config';
import { ManagerAttendanceQrScanResponseSchema } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/schemas/ManagerAttendanceQrScannerApiSchema';
import { apiFetch, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from QR scanner service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
}

export async function scanManagerAttendanceQr(
  body: { smartId: string; action: 'CHECK_IN' | 'CHECK_OUT' },
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(MANAGER_ATTENDANCE_QR_SCANNER_API.SCAN, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerAttendanceQrScanResponseSchema.safeParse(res.data ?? {});
  if (!parsed.success) return invalidContractResponse<Record<string, unknown>>(res.requestId);
  return { ...res, data: parsed.data as Record<string, unknown> };
}
