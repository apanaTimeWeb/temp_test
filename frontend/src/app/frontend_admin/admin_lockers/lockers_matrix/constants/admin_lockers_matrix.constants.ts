// RESPONSIBILITY: Module-local HTTP status codes and skeleton slot constants for admin_lockers_matrix.

export const ADMIN_LOCKERS_MATRIX_HTTP_STATUS = {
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

export const ADMIN_LOCKERS_MATRIX_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;

export const ADMIN_LOCKERS_MATRIX_SKELETON_LOCKERS = [
  'lk-1', 'lk-2', 'lk-3', 'lk-4', 'lk-5', 'lk-6',
  'lk-7', 'lk-8', 'lk-9', 'lk-10', 'lk-11', 'lk-12',
] as const;
