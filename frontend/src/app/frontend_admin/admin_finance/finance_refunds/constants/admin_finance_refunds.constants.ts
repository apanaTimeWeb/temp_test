// RESPONSIBILITY: Module-local constants for HTTP status codes and structural skeleton placeholders.

export const ADMIN_FINANCE_REFUNDS_HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ADMIN_FINANCE_REFUNDS_SKELETON_KPIS = [
  'refund-skel-kpi-1',
  'refund-skel-kpi-2',
  'refund-skel-kpi-3',
  'refund-skel-kpi-4',
] as const;

export const ADMIN_FINANCE_REFUNDS_SKELETON_ROWS = [
  'refund-skel-row-1',
  'refund-skel-row-2',
  'refund-skel-row-3',
  'refund-skel-row-4',
  'refund-skel-row-5',
] as const;
