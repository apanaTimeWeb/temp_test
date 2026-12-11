import { MANAGER_ATTENDANCE_ABSENTEE_REPORT_API } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/config/manager_attendance_absentee_report.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerAbsenteeReport() {
  return apiFetch<unknown>(MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.LIST, { method: 'GET' });
}

export async function notifyManagerAbsenteeParent(id: string) {
  return apiFetch<unknown>(`${MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.LIST}/${encodeURIComponent(id)}/notify-parent`, {
    method: 'POST',
    headers: { 'Idempotency-Key': createIdempotencyKey() },
    body: JSON.stringify({}),
  });
}

export async function sendManagerAbsenteeAlerts() {
  return apiFetch<unknown>(MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.SEND_ALERTS, {
    method: 'POST',
    headers: { 'Idempotency-Key': createIdempotencyKey() },
    body: JSON.stringify({}),
  });
}
