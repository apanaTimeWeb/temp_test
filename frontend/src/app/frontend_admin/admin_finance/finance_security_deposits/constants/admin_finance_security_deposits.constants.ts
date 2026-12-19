// RESPONSIBILITY: Module-local constants for HTTP status codes and structural skeleton placeholders.

export const ADMIN_FINANCE_SECURITY_DEPOSITS_HTTP_STATUS = {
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

export const ADMIN_FINANCE_SECURITY_DEPOSITS_SKELETON_KPIS = [
  'deposit-skel-kpi-1',
  'deposit-skel-kpi-2',
  'deposit-skel-kpi-3',
  'deposit-skel-kpi-4',
] as const;

export const ADMIN_FINANCE_SECURITY_DEPOSITS_SKELETON_ROWS = [
  'deposit-skel-row-1',
  'deposit-skel-row-2',
  'deposit-skel-row-3',
  'deposit-skel-row-4',
  'deposit-skel-row-5',
] as const;
