// RESPONSIBILITY: Module-local constants for HTTP status codes and structural skeleton placeholders.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_FINANCE_SECURITY_DEPOSITS_HTTP_STATUS = {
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

export const ADMIN_FINANCE_SECURITY_DEPOSITS_SKELETON_KPIS = [
  'deposit-skel-kpi-1',
  'deposit-skel-kpi-2',
  'deposit-skel-kpi-3',
  'deposit-skel-kpi-4',
] as const;

export const ADMIN_FINANCE_SECURITY_DEPOSITS_SKELETON_ROWS = [
  'deposit-skel-row-1',
  'deposit-skel-row-2',
  'deposit-skel-row-3',
  'deposit-skel-row-4',
  'deposit-skel-row-5',
] as const;
