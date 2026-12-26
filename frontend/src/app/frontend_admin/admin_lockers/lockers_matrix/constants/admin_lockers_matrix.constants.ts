// RESPONSIBILITY: Module-local HTTP status codes and skeleton slot constants for admin_lockers_matrix.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_LOCKERS_MATRIX_HTTP_STATUS = {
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

export const ADMIN_LOCKERS_MATRIX_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;

export const ADMIN_LOCKERS_MATRIX_SKELETON_LOCKERS = [
  'lk-1', 'lk-2', 'lk-3', 'lk-4', 'lk-5', 'lk-6',
  'lk-7', 'lk-8', 'lk-9', 'lk-10', 'lk-11', 'lk-12',
] as const;
