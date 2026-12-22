// RESPONSIBILITY: HTTP status and structural skeleton constants owned by admin_accounting / accounts_financial_reports.

export const ADMIN_ACCOUNTS_FINANCIAL_REPORTS_HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ADMIN_ACCOUNTS_FINANCIAL_REPORTS_SKELETON_KPIS = [
  'fin-report-skel-kpi-1',
  'fin-report-skel-kpi-2',
  'fin-report-skel-kpi-3',
] as const;

export const ADMIN_ACCOUNTS_FINANCIAL_REPORTS_SKELETON_ROWS = [
  'fin-report-skel-row-1',
  'fin-report-skel-row-2',
  'fin-report-skel-row-3',
  'fin-report-skel-row-4',
] as const;
