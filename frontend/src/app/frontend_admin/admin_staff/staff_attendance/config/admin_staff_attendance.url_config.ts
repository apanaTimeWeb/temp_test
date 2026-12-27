export const ADMIN_STAFF_ATTENDANCE_ROUTES = {
  INDEX: '/admin/admin_staff/staff_attendance',
} as const;

export const ADMIN_STAFF_ATTENDANCE_API = {
  LIST: '/api/v1/admin/staff_attendance',
  MARK: '/api/v1/admin/staff_attendance',
  ROSTER: '/api/v1/admin/staff_attendance/roster',
  CREATE_ROSTER: '/api/v1/admin/staff_attendance/roster',
  REGULARIZE: '/api/v1/admin/staff_attendance/regularize',
  LEAVES: '/api/v1/admin/staff_attendance/leaves',
  CREATE_LEAVE: '/api/v1/admin/staff_attendance/leaves',
  STAFF_OPTIONS: '/api/v1/admin/staff_attendance/staff-options',
  SHIFT_OPTIONS: '/api/v1/admin/staff_attendance/shift-options',
  LEAVE_DECISION: (leaveId: string) => `/api/v1/admin/staff_attendance/leaves/${encodeURIComponent(leaveId)}/decision`,
} as const;
