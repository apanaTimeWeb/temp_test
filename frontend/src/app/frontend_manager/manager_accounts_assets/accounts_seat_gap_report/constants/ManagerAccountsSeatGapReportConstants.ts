/** Module-owned constants and backend DTO bounds for manager accounts_seat_gap_report. */
export const MANAGER_SEAT_GAP_TIME_HORIZONS = [
  'all',
  'today',
  'this_week',
  'this_month',
  'custom',
] as const;

export const MANAGER_SEAT_GAP_STATUS_VALUES = ['vacant', 'maintenance'] as const;

/** Named HTTP status constants (http-status-codes is not installed in host package.json). */
export const MANAGER_SEAT_GAP_HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
} as const;

export const MANAGER_SEAT_GAP_ERROR_CODES = {
  INVALID_RESPONSE_SCHEMA: 'INVALID_RESPONSE_SCHEMA',
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  REQUEST_FAILED: 'REQUEST_FAILED',
} as const;

export const MANAGER_SEAT_GAP_LIMITS = {
  MAX_QUERY_LIMIT: 100,
  DEFAULT_QUERY_LIMIT: 100,
  SEARCH_MAX: 100,
  SEARCH_DEBOUNCE_MS: 300,
  HIGH_GAP_DAYS: 20,
  MID_GAP_DAYS: 10,
  DEFAULT_DAILY_RATE_RUPEES: 50,
  EARLY_BIRD_WAIVER_RUPEES: 100,
} as const;

export type ManagerSeatGapTimeHorizon = (typeof MANAGER_SEAT_GAP_TIME_HORIZONS)[number];
export type ManagerSeatGapStatus = (typeof MANAGER_SEAT_GAP_STATUS_VALUES)[number];
