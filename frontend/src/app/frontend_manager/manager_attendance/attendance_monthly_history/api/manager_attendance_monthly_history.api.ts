import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_API } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/config/manager_attendance_monthly_history.url_config';
import { ManagerAttendanceMonthlyHistoryListSchema } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/schemas/ManagerAttendanceMonthlyHistoryApiSchema';
import { apiFetch, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from monthly attendance history service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
}

export async function fetchManagerAttendanceMonthlyHistory(month?: string) {
  const qs = month ? `?month=${encodeURIComponent(month)}` : '';
  const res = await apiFetch<unknown>(`${MANAGER_ATTENDANCE_MONTHLY_HISTORY_API.LIST}${qs}`, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerAttendanceMonthlyHistoryListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}
