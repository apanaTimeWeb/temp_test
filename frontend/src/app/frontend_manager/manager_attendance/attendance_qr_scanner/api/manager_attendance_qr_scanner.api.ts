import { MANAGER_ATTENDANCE_QR_SCANNER_API } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/config/manager_attendance_qr_scanner.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function scanManagerAttendanceQr(body: { smartId: string; action: 'CHECK_IN' | 'CHECK_OUT' }) {
  return apiFetch<Record<string, unknown>>(MANAGER_ATTENDANCE_QR_SCANNER_API.SCAN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': createIdempotencyKey() },
    body: JSON.stringify(body),
  });
}
