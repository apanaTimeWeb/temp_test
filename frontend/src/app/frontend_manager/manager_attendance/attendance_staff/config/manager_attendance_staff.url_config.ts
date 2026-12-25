export const MANAGER_ATTENDANCE_STAFF_ROUTES = {
  root: '/frontend_manager/manager_attendance/attendance_staff',
} as const;

export const MANAGER_ATTENDANCE_STAFF_API = {
  LIST: '/api/v1/manager/attendance/staff',
  ROSTER: '/api/v1/manager/attendance/staff/roster',
  PUNCH: '/api/v1/manager/attendance/staff/punch',
  LEAVES: '/api/v1/manager/attendance/staff/leaves',
} as const;
