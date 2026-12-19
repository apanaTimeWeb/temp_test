// RESPONSIBILITY: Filter option, HTTP status, and structural skeleton constants owned by admin_accounting / accounts_seat_gap_report.

export const ADMIN_ACCOUNTING_SHIFT_FILTER_OPTIONS = ['all', 'Morning', 'Afternoon', 'Night', '24-Hour'] as const;
export const ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS = ['all', 'vacant', 'maintenance'] as const;

export const ADMIN_ACCOUNTS_SEAT_GAP_REPORT_HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ADMIN_ACCOUNTS_SEAT_GAP_REPORT_SKELETON_KPIS = [
  'seat-gap-skel-kpi-1',
  'seat-gap-skel-kpi-2',
  'seat-gap-skel-kpi-3',
  'seat-gap-skel-kpi-4',
] as const;

export const ADMIN_ACCOUNTS_SEAT_GAP_REPORT_SKELETON_ROWS = [
  'seat-gap-skel-row-1',
  'seat-gap-skel-row-2',
  'seat-gap-skel-row-3',
  'seat-gap-skel-row-4',
  'seat-gap-skel-row-5',
] as const;
