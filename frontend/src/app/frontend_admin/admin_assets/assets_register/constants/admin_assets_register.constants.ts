// RESPONSIBILITY: Asset category, status, AMC status, HTTP status, and structural skeleton constants owned by admin_assets / assets_register.

import { StatusCodes } from 'http-status-codes';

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
  OK: StatusCodes.OK,
  CREATED: StatusCodes.CREATED,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  CONFLICT: StatusCodes.CONFLICT,
  UNPROCESSABLE_ENTITY: StatusCodes.UNPROCESSABLE_ENTITY,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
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
