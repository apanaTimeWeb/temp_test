// RESPONSIBILITY: HTTP status and structural skeleton constants owned by admin_staff / staff_payroll.

export const ADMIN_STAFF_PAYROLL_HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ADMIN_STAFF_PAYROLL_SKELETON_KPIS = [
  'staff-pay-skel-kpi-1',
  'staff-pay-skel-kpi-2',
  'staff-pay-skel-kpi-3',
  'staff-pay-skel-kpi-4',
] as const;

export const ADMIN_STAFF_PAYROLL_SKELETON_ROWS = [
  'staff-pay-skel-row-1',
  'staff-pay-skel-row-2',
  'staff-pay-skel-row-3',
  'staff-pay-skel-row-4',
  'staff-pay-skel-row-5',
] as const;
