// RESPONSIBILITY: HTTP status and structural skeleton constants owned by admin_staff / staff_directory.

export const ADMIN_STAFF_DIRECTORY_HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ADMIN_STAFF_DIRECTORY_SKELETON_KPIS = [
  'staff-dir-skel-kpi-1',
  'staff-dir-skel-kpi-2',
  'staff-dir-skel-kpi-3',
  'staff-dir-skel-kpi-4',
] as const;

export const ADMIN_STAFF_DIRECTORY_SKELETON_ROWS = [
  'staff-dir-skel-row-1',
  'staff-dir-skel-row-2',
  'staff-dir-skel-row-3',
  'staff-dir-skel-row-4',
  'staff-dir-skel-row-5',
] as const;
