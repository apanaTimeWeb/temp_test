/**
 * Canonical module-owned constants for manager assets_register.
 * Status values match backend asset register lifecycle (WORKING/MAINTENANCE/DISPOSED).
 */
export const MANAGER_ASSETS_REGISTER_CATEGORIES = [
  'Appliance',
  'Electronics',
  'Furniture',
  'Security',
] as const;

export const MANAGER_ASSETS_REGISTER_STATUSES = [
  'active',
  'maintenance',
  'disposed',
] as const;

export const MANAGER_ASSETS_REGISTER_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 120,
  CATEGORY_MAX: 64,
  LOCATION_MAX: 120,
  VENDOR_NAME_MAX: 120,
  SERIAL_NUMBER_MAX: 100,
  NOTES_MAX: 500,
  STATUS_MAX: 32,
  COST_MINOR_MAX: 100_000_000_000,
  SEARCH_MAX: 100,
  PAGE_LIMIT_MAX: 100,
  DEBOUNCE_MS: 300,
} as const;

export const MANAGER_ASSETS_REGISTER_HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
} as const;

export type ManagerAssetsRegisterCategory = (typeof MANAGER_ASSETS_REGISTER_CATEGORIES)[number];
export type ManagerAssetsRegisterStatus = (typeof MANAGER_ASSETS_REGISTER_STATUSES)[number];
