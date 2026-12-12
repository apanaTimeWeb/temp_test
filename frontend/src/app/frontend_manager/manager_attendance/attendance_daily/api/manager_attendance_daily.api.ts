import { MANAGER_ATTENDANCE_DAILY_API } from '@/app/frontend_manager/manager_attendance/attendance_daily/config/manager_attendance_daily.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerDailyAttendance(date: string) {
  return apiFetch<unknown>(`${MANAGER_ATTENDANCE_DAILY_API.LIST}?date=${encodeURIComponent(date)}`, {
    method: 'GET',
  });
}

export async function bulkMarkManagerDailyAttendance(records: unknown[], idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_ATTENDANCE_DAILY_API.BULK_MARK, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({ records }),
  });
}
