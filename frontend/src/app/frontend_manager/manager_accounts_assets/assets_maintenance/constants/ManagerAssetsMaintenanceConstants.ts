/** Module-owned constants and backend DTO bounds for manager assets_maintenance. */
export const MANAGER_MAINTENANCE_STATUSES = ['pending', 'in-progress', 'completed'] as const;
export const MANAGER_MAINTENANCE_PRIORITIES = ['routine', 'urgent', 'emergency'] as const;
export const MANAGER_MAINTENANCE_TYPES = ['preventive', 'breakdown', 'inspection'] as const;
export const MANAGER_MAINTENANCE_PAYMENT_SOURCES = ['petty_cash', 'bank_direct'] as const;

/** Named HTTP status constants (http-status-codes is not installed in host package.json). */
export const MANAGER_MAINTENANCE_HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
} as const;

export const MANAGER_MAINTENANCE_ERROR_CODES = {
  INVALID_RESPONSE_SCHEMA: 'INVALID_RESPONSE_SCHEMA',
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  REQUEST_FAILED: 'REQUEST_FAILED',
} as const;

/** Exact limits matching backend CreateManagerAssetMaintenanceDto and ManagerAssetsMaintenanceQueryDto. */
export const MANAGER_MAINTENANCE_LIMITS = {
  MAX_QUERY_LIMIT: 100,
  DEFAULT_QUERY_LIMIT: 100,
  ISSUE_MIN: 3,
  ISSUE_MAX: 500,
  VENDOR_MAX: 120,
  COST_MINOR_MIN: 0,
  COST_MINOR_MAX: 1_000_000_000,
  SEARCH_MAX: 100,
  SEARCH_DEBOUNCE_MS: 300,
} as const;
