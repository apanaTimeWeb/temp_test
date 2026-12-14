import { MANAGER_ATTENDANCE_DAILY_API } from '@/app/frontend_manager/manager_attendance/attendance_daily/config/manager_attendance_daily.url_config';
import {
  ManagerAttendanceDailyBulkMarkResponseSchema,
  ManagerAttendanceDailyListApiSchema,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/schemas/ManagerAttendanceDailyApiSchema';
import { apiFetch, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from daily attendance service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
}

export async function fetchManagerDailyAttendance(date: string) {
  const res = await apiFetch<unknown>(`${MANAGER_ATTENDANCE_DAILY_API.LIST}?date=${encodeURIComponent(date)}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerAttendanceDailyListApiSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

export async function bulkMarkManagerDailyAttendance(records: unknown[], idempotencyKey: string) {
  const res = await apiFetch<unknown>(MANAGER_ATTENDANCE_DAILY_API.BULK_MARK, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({ records }),
  });
  if (!res.success) return res;
  const parsed = ManagerAttendanceDailyBulkMarkResponseSchema.safeParse(res.data ?? {});
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}
