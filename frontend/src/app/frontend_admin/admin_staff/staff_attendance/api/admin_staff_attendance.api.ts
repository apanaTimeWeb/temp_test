import { ADMIN_STAFF_ATTENDANCE_API } from '@/app/frontend_admin/admin_staff/staff_attendance/config/admin_staff_attendance.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminStaffAttendance(branchId?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<Array<Record<string, unknown>>>(`${ADMIN_STAFF_ATTENDANCE_API.LIST}${qs}`, { method: 'GET' });
}

export async function fetchAdminStaffRoster(branchId?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<Array<Record<string, unknown>>>(`${ADMIN_STAFF_ATTENDANCE_API.ROSTER}${qs}`, { method: 'GET' });
}

export async function fetchAdminStaffLeaves(branchId?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<Array<Record<string, unknown>>>(`${ADMIN_STAFF_ATTENDANCE_API.LEAVES}${qs}`, { method: 'GET' });
}

export async function regularizeAdminStaffAttendance(
  body: {
    branchId: string;
    staffId: string;
    attendanceDate: string;
    status: string;
    regularizationNote: string;
    totalHours?: string;
  },
  idempotencyKey: string,
) {
  return apiFetch(ADMIN_STAFF_ATTENDANCE_API.REGULARIZE, {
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
  return apiFetch(ADMIN_STAFF_ATTENDANCE_API.LEAVE_DECISION(leaveId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ status }),
  });
}
