// RESPONSIBILITY: Module-local HTTP status codes and skeleton slot constants for admin_shifts_gap.

export const ADMIN_SHIFTS_GAP_HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ADMIN_SHIFTS_GAP_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;

export const ADMIN_SHIFTS_GAP_SKELETON_CARDS = ['card-1', 'card-2', 'card-3'] as const;
