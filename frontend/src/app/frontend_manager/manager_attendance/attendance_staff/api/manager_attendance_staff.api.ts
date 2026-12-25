import { MANAGER_ATTENDANCE_STAFF_API } from '@/app/frontend_manager/manager_attendance/attendance_staff/config/manager_attendance_staff.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';

export interface ManagerStaffRosterItem {
  id: string;
  staffCode: string | null;
  name: string;
  roleLabel: string;
  status: string;
}

export interface ManagerStaffAttendanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  attendanceDate: string;
  status: 'PRESENT' | 'LATE' | 'ABSENT' | 'ON_LEAVE';
  checkInAt: string | null;
  checkOutAt: string | null;
  totalHours: string;
  shiftName: string | null;
  note: string | null;
}

export async function fetchManagerStaffRoster(): Promise<ManagerStaffRosterItem[]> {
  const res = await apiFetch<ManagerStaffRosterItem[]>(MANAGER_ATTENDANCE_STAFF_API.ROSTER, { method: 'GET' });
  if (!res.success || !Array.isArray(res.data)) {
    throw new ApiResponseError(res.message || 'Failed to load staff roster', {
      errorCode: !res.success ? res.errorCode : undefined,
      statusCode: !res.success ? res.statusCode : undefined,
      requestId: res.requestId,
    });
  }
  return res.data;
}

export async function fetchManagerStaffAttendance(date: string): Promise<ManagerStaffAttendanceRecord[]> {
  const res = await apiFetch<ManagerStaffAttendanceRecord[]>(
    `${MANAGER_ATTENDANCE_STAFF_API.LIST}?date=${encodeURIComponent(date)}`,
    { method: 'GET' },
  );
  if (!res.success || !Array.isArray(res.data)) {
    throw new ApiResponseError(res.message || 'Failed to load staff attendance', {
      errorCode: !res.success ? res.errorCode : undefined,
      statusCode: !res.success ? res.statusCode : undefined,
      requestId: res.requestId,
    });
  }
  return res.data;
}

export async function submitManagerStaffPunch(payload: {
  staffId: string;
  attendanceDate: string;
  action: 'CHECK_IN' | 'CHECK_OUT' | 'MARK';
  status?: 'PRESENT' | 'LATE' | 'ABSENT' | 'ON_LEAVE';
  note?: string;
}): Promise<ManagerStaffAttendanceRecord> {
  const res = await apiFetch<ManagerStaffAttendanceRecord>(MANAGER_ATTENDANCE_STAFF_API.PUNCH, {
    method: 'POST',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify(payload),
  });
  if (!res.success || !res.data) {
    throw new ApiResponseError(res.message || 'Failed to update staff attendance', {
      errorCode: !res.success ? res.errorCode : undefined,
      statusCode: !res.success ? res.statusCode : undefined,
      requestId: res.requestId,
    });
  }
  return res.data;
}
