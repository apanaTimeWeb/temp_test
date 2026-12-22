import { ADMIN_STAFF_ATTENDANCE_API } from '@/app/frontend_admin/admin_staff/staff_attendance/config/admin_staff_attendance.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminStaffAttendance(
  branchId?: string,
  attendanceDate?: string,
  page = 1,
  limit = 100,
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    params.set('branchId', branchId);
  }
  if (attendanceDate && attendanceDate.trim()) {
    params.set('attendanceDate', attendanceDate.trim().slice(0, 10));
  }
  return apiFetch<Array<Record<string, unknown>>>(`${ADMIN_STAFF_ATTENDANCE_API.LIST}?${params.toString()}`, { method: 'GET' });
}

export async function fetchAdminStaffRoster(branchId?: string, page = 1, limit = 100) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    params.set('branchId', branchId);
  }
  return apiFetch<Array<Record<string, unknown>>>(`${ADMIN_STAFF_ATTENDANCE_API.ROSTER}?${params.toString()}`, { method: 'GET' });
}

export async function fetchAdminStaffLeaves(branchId?: string, page = 1, limit = 100) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    params.set('branchId', branchId);
  }
  return apiFetch<Array<Record<string, unknown>>>(`${ADMIN_STAFF_ATTENDANCE_API.LEAVES}?${params.toString()}`, { method: 'GET' });
}

export async function regularizeAdminStaffAttendance(
  body: {
    branchId: string;
    staffId: string;
    attendanceDate: string;
    status: string;
    regularizationNote: string;
    totalHours?: string;
    checkInAt?: string;
    checkOutAt?: string;
  },
  idempotencyKey: string,
) {
  return apiFetch<Record<string, unknown>>(ADMIN_STAFF_ATTENDANCE_API.REGULARIZE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function markAdminStaffAttendance(
  body: {
    branchId: string;
    staffId: string;
    attendanceDate: string;
    status: string;
    shiftName?: string;
    shiftType?: string;
    shiftTiming?: string;
    totalHours?: string;
    checkInAt?: string;
    checkOutAt?: string;
  },
  idempotencyKey: string,
) {
  return apiFetch(ADMIN_STAFF_ATTENDANCE_API.MARK, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function decideAdminStaffLeave(
  leaveId: string,
  status: 'APPROVED' | 'REJECTED',
  idempotencyKey: string,
) {
  return apiFetch<Record<string, unknown>>(ADMIN_STAFF_ATTENDANCE_API.LEAVE_DECISION(leaveId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ status }),
  });
}
