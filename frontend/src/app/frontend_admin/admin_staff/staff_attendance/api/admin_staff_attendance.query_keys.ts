export interface AdminStaffAttendanceQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
  attendanceDate?: string | null;
}

function normalizeScope(scope?: AdminStaffAttendanceQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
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
} as const;
