// RESPONSIBILITY: Module-local constants for HTTP status codes and structural skeleton placeholders.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_FINANCE_REFUNDS_HTTP_STATUS = {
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

export const ADMIN_FINANCE_REFUNDS_SKELETON_KPIS = [
  'refund-skel-kpi-1',
  'refund-skel-kpi-2',
  'refund-skel-kpi-3',
  'refund-skel-kpi-4',
] as const;

export const ADMIN_FINANCE_REFUNDS_SKELETON_ROWS = [
  'refund-skel-row-1',
  'refund-skel-row-2',
  'refund-skel-row-3',
  'refund-skel-row-4',
  'refund-skel-row-5',
] as const;
