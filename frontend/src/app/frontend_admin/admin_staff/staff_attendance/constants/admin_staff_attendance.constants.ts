// RESPONSIBILITY: HTTP status and structural skeleton constants owned by admin_staff / staff_attendance.

export const ADMIN_STAFF_ATTENDANCE_HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ADMIN_STAFF_ATTENDANCE_SKELETON_KPIS = [
  'staff-att-skel-kpi-1',
  'staff-att-skel-kpi-2',
  'staff-att-skel-kpi-3',
  'staff-att-skel-kpi-4',
] as const;

export const ADMIN_STAFF_ATTENDANCE_SKELETON_ROWS = [
  'staff-att-skel-row-1',
  'staff-att-skel-row-2',
  'staff-att-skel-row-3',
  'staff-att-skel-row-4',
  'staff-att-skel-row-5',
] as const;
