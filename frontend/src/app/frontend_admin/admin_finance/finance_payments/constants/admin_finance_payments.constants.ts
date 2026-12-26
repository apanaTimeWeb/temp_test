// RESPONSIBILITY: Module-local HTTP status codes and skeleton slot constants for admin_finance_payments.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_FINANCE_PAYMENTS_HTTP_STATUS = {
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

export const ADMIN_FINANCE_PAYMENTS_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;

export const ADMIN_FINANCE_PAYMENTS_SKELETON_ROWS = [
  'row-1',
  'row-2',
  'row-3',
  'row-4',
  'row-5',
  'row-6',
] as const;
