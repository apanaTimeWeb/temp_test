import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_API } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/config/manager_attendance_monthly_history.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchManagerAttendanceMonthlyHistory(month?: string) {
  const qs = month ? `?month=${encodeURIComponent(month)}` : '';
  return apiFetch<unknown>(`${MANAGER_ATTENDANCE_MONTHLY_HISTORY_API.LIST}${qs}`, { method: 'GET' });
}
