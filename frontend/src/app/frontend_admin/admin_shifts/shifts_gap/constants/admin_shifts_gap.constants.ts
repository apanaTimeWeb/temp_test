// RESPONSIBILITY: Module-local HTTP status codes, default currency, and skeleton slot constants for admin_shifts_gap.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY = 'INR' as const;

export const ADMIN_SHIFTS_GAP_HTTP_STATUS = {
  OK: StatusCodes.OK,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
} as const;

export const ADMIN_SHIFTS_GAP_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;

export const ADMIN_SHIFTS_GAP_SKELETON_CARDS = ['card-1', 'card-2', 'card-3'] as const;
