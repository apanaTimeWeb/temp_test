// RESPONSIBILITY: Asset category, status, AMC status, HTTP status, and structural skeleton constants owned by admin_assets / assets_register.

export const ADMIN_ASSET_CATEGORIES = [
  'AC_HVAC',
  'INVERTER_POWER',
  'FURNITURE',
  'WATER_PURIFIER',
  'CCTV_SECURITY',
  'NETWORK_HARDWARE',
  'ELECTRONICS',
  'OTHER',
] as const;

export const ADMIN_ASSET_STATUSES = [
  'OPERATIONAL',
  'MAINTENANCE_REQUIRED',
  'UNDER_REPAIR',
  'DISPOSED',
] as const;

export const ADMIN_ASSET_AMC_STATUSES = [
  'ACTIVE_AMC',
  'UNDER_WARRANTY',
  'EXPIRED_NO_AMC',
  'NOT_APPLICABLE',
] as const;

export const ADMIN_ASSETS_REGISTER_HTTP_STATUS = {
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

export const ADMIN_ASSETS_REGISTER_SKELETON_KPIS = [
  'assets-skel-kpi-1',
  'assets-skel-kpi-2',
  'assets-skel-kpi-3',
  'assets-skel-kpi-4',
] as const;

export const ADMIN_ASSETS_REGISTER_SKELETON_ROWS = [
  'assets-skel-row-1',
  'assets-skel-row-2',
  'assets-skel-row-3',
  'assets-skel-row-4',
  'assets-skel-row-5',
] as const;
