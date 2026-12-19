// RESPONSIBILITY: Asset category, status, and AMC status constants owned by admin_assets / assets_register.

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
