// RESPONSIBILITY: Module-local HTTP status codes and skeleton slot constants for admin_finance_payments.

export const ADMIN_FINANCE_PAYMENTS_HTTP_STATUS = {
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

export const ADMIN_FINANCE_PAYMENTS_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;

export const ADMIN_FINANCE_PAYMENTS_SKELETON_ROWS = [
  'row-1',
  'row-2',
  'row-3',
  'row-4',
  'row-5',
  'row-6',
] as const;
