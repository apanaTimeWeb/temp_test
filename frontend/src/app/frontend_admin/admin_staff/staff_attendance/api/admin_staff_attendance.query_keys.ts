export interface AdminStaffAttendanceQueryScope {
  role?: string | null;
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
  attendanceDate?: string | null;
}

export function buildStaffAttendanceScopeKey(scope?: AdminStaffAttendanceQueryScope): string {
  return [
    scope?.role ?? 'admin',
    scope?.libraryId ?? '',
    scope?.branchId ?? 'all',
    scope?.userId ?? '',
  ].join('|');
}

function normalizeScope(scope?: AdminStaffAttendanceQueryScope) {
  return {
    role: scope?.role ?? 'admin',
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
    userId: scope?.userId ?? null,
    attendanceDate: scope?.attendanceDate ?? null,
  };
}

export const ADMIN_STAFF_ATTENDANCE_QUERY_KEYS = {
  all: ['admin', 'staff', 'attendance'] as const,
  logs: (scope?: AdminStaffAttendanceQueryScope) =>
    [...ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.all, 'logs', normalizeScope(scope)] as const,
  roster: (scope?: AdminStaffAttendanceQueryScope) =>
    [...ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.all, 'roster', normalizeScope(scope)] as const,
  leaves: (scope?: AdminStaffAttendanceQueryScope) =>
    [...ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.all, 'leaves', normalizeScope(scope)] as const,
  staffOptions: (scope?: AdminStaffAttendanceQueryScope) =>
    [...ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.all, 'staff-options', normalizeScope(scope)] as const,
  shiftOptions: (scope?: AdminStaffAttendanceQueryScope) =>
    [...ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.all, 'shift-options', normalizeScope(scope)] as const,
} as const;
