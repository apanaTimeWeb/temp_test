import { MANAGER_ATTENDANCE_ABSENTEE_REPORT_API } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/config/manager_attendance_absentee_report.url_config';
import {
  ManagerAttendanceAbsenteeListSchema,
  ManagerAttendanceAbsenteeMutationResponseSchema,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/schemas/ManagerAttendanceAbsenteeReportApiSchema';
import { apiFetch, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from absentee report service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
}

export async function fetchManagerAbsenteeReport() {
  const res = await apiFetch<unknown>(MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.LIST, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerAttendanceAbsenteeListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

export async function notifyManagerAbsenteeParent(id: string, idempotencyKey: string) {
  const res = await apiFetch<unknown>(MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.NOTIFY_PARENT(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({}),
  });
  if (!res.success) return res;
  const parsed = ManagerAttendanceAbsenteeMutationResponseSchema.safeParse(res.data ?? {});
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

export async function sendManagerAbsenteeAlerts(idempotencyKey: string) {
  const res = await apiFetch<unknown>(MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.SEND_ALERTS, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({}),
  });
  if (!res.success) return res;
  const parsed = ManagerAttendanceAbsenteeMutationResponseSchema.safeParse(res.data ?? {});
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

export async function setManagerAbsenteeExcusedLeave(
  id: string,
  body: { excused: boolean; leaveReason?: string; leaveDuration?: string },
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.EXCUSED_LEAVE(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerAttendanceAbsenteeMutationResponseSchema.safeParse(res.data ?? {});
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}
