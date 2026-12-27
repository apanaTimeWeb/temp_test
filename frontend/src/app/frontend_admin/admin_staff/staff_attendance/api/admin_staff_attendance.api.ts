import { ADMIN_STAFF_ATTENDANCE_API } from '@/app/frontend_admin/admin_staff/staff_attendance/config/admin_staff_attendance.url_config';
import { apiFetch } from '@/lib/api';

async function fetchAllAttendancePages(
  baseUrl: string,
  baseParams: URLSearchParams,
  explicitPage: number,
  limit: number,
) {
  const build = (p: number) => {
    const sp = new URLSearchParams(baseParams);
    sp.set('page', String(p));
    sp.set('limit', String(limit));
    return `${baseUrl}?${sp.toString()}`;
  };
  const first = await apiFetch<Array<Record<string, unknown>>>(build(explicitPage), { method: 'GET' });
  if (!first.success || !Array.isArray(first.data) || explicitPage > 1) return first;
  const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? first.data.length) / limit)) || 1));
  if (totalPages <= 1) return first;
  const byId = new Map<string, Record<string, unknown>>();
  const add = (rows: Array<Record<string, unknown>>, offset: number) => rows.forEach((r, i) => byId.set(String(r.id ?? `${offset}-${i}`), r));
  add(first.data, 0);
  for (let p = 2; p <= totalPages; p++) {
    const next = await apiFetch<Array<Record<string, unknown>>>(build(p), { method: 'GET' });
    if (!next.success) return next;
    if (Array.isArray(next.data)) add(next.data, p * limit);
  }
  return { ...first, data: Array.from(byId.values()) };
}

export async function fetchAdminStaffAttendance(branchId?: string, attendanceDate?: string, page = 1, limit = 100) {
  const params = new URLSearchParams();
  if (branchId && branchId !== 'all' && branchId !== 'ALL') params.set('branchId', branchId);
  if (attendanceDate && attendanceDate.trim()) params.set('attendanceDate', attendanceDate.trim().slice(0, 10));
  return fetchAllAttendancePages(ADMIN_STAFF_ATTENDANCE_API.LIST, params, page, limit);
}

export async function fetchAdminStaffRoster(branchId?: string, page = 1, limit = 100) {
  const params = new URLSearchParams();
  if (branchId && branchId !== 'all' && branchId !== 'ALL') params.set('branchId', branchId);
  return fetchAllAttendancePages(ADMIN_STAFF_ATTENDANCE_API.ROSTER, params, page, limit);
}

export async function fetchAdminStaffLeaves(branchId?: string, page = 1, limit = 100) {
  const params = new URLSearchParams();
  if (branchId && branchId !== 'all' && branchId !== 'ALL') params.set('branchId', branchId);
  return fetchAllAttendancePages(ADMIN_STAFF_ATTENDANCE_API.LEAVES, params, page, limit);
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
  return apiFetch<Record<string, unknown>>(ADMIN_STAFF_ATTENDANCE_API.MARK, {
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

export async function createAdminStaffRoster(
  body: { branchId: string; staffId: string; shiftType: string; timing: string; daysActive: string[] },
  idempotencyKey: string,
) {
  return apiFetch<Record<string, unknown>>(ADMIN_STAFF_ATTENDANCE_API.CREATE_ROSTER, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export interface AdminStaffAttendanceStaffOption {
  id: string;
  branchId: string;
  name: string;
  staffCode: string | null;
  roleLabel: string | null;
}

export interface AdminStaffAttendanceShiftOption {
  id: string;
  branchId: string;
  name: string;
  startTime: string;
  endTime: string;
  timing: string;
  active: boolean;
}

function buildBranchQuery(branchId?: string): string {
  if (!branchId || branchId === 'all' || branchId === 'ALL') return '';
  return `?${new URLSearchParams({ branchId }).toString()}`;
}

export async function fetchAdminStaffAttendanceStaffOptions(branchId?: string) {
  return apiFetch<AdminStaffAttendanceStaffOption[]>(
    `${ADMIN_STAFF_ATTENDANCE_API.STAFF_OPTIONS}${buildBranchQuery(branchId)}`,
    { method: 'GET' },
  );
}

export async function fetchAdminStaffAttendanceShiftOptions(branchId?: string) {
  return apiFetch<AdminStaffAttendanceShiftOption[]>(
    `${ADMIN_STAFF_ATTENDANCE_API.SHIFT_OPTIONS}${buildBranchQuery(branchId)}`,
    { method: 'GET' },
  );
}

export async function createAdminStaffLeave(
  body: { branchId: string; staffId: string; fromDate: string; toDate: string; leaveType: string; daysCount: number; reason: string },
  idempotencyKey: string,
) {
  return apiFetch<Record<string, unknown>>(ADMIN_STAFF_ATTENDANCE_API.CREATE_LEAVE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}
