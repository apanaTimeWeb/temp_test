import { MANAGER_ATTENDANCE_ABSENTEE_REPORT_API } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/config/manager_attendance_absentee_report.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerAbsenteeReport() {
  return apiFetch<unknown>(MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.LIST, { method: 'GET' });
}

export async function notifyManagerAbsenteeParent(id: string, idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.NOTIFY_PARENT(id), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({}),
  });
}

export async function sendManagerAbsenteeAlerts(idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.SEND_ALERTS, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({}),
  });
}
