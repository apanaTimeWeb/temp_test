// RESPONSIBILITY: Module-local constants for HTTP status codes and structural skeleton placeholders.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_FINANCE_REFERRALS_HTTP_STATUS = {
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

export const ADMIN_FINANCE_REFERRALS_SKELETON_KPIS = [
  'referral-skel-kpi-1',
  'referral-skel-kpi-2',
  'referral-skel-kpi-3',
  'referral-skel-kpi-4',
] as const;

export const ADMIN_FINANCE_REFERRALS_SKELETON_ROWS = [
  'referral-skel-row-1',
  'referral-skel-row-2',
  'referral-skel-row-3',
  'referral-skel-row-4',
  'referral-skel-row-5',
] as const;
