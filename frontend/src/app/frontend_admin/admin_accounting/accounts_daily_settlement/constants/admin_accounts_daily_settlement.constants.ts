// RESPONSIBILITY: Module-local constants for HTTP status codes and structural skeleton placeholders.

export const ADMIN_ACCOUNTS_DAILY_SETTLEMENT_HTTP_STATUS = {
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

export const ADMIN_ACCOUNTS_DAILY_SETTLEMENT_SKELETON_KPIS = [
  'settlement-skel-kpi-1',
  'settlement-skel-kpi-2',
  'settlement-skel-kpi-3',
  'settlement-skel-kpi-4',
] as const;

export const ADMIN_ACCOUNTS_DAILY_SETTLEMENT_SKELETON_ROWS = [
  'settlement-skel-row-1',
  'settlement-skel-row-2',
  'settlement-skel-row-3',
  'settlement-skel-row-4',
  'settlement-skel-row-5',
] as const;
