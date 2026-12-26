// RESPONSIBILITY: HTTP status and structural skeleton constants owned by admin_communication / communication_notices.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_COMMUNICATION_NOTICES_HTTP_STATUS = {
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

export const ADMIN_COMMUNICATION_NOTICES_SKELETON_KPIS = [
  'notices-skel-kpi-1',
  'notices-skel-kpi-2',
  'notices-skel-kpi-3',
  'notices-skel-kpi-4',
] as const;

export const ADMIN_COMMUNICATION_NOTICES_SKELETON_ROWS = [
  'notices-skel-row-1',
  'notices-skel-row-2',
  'notices-skel-row-3',
  'notices-skel-row-4',
  'notices-skel-row-5',
] as const;
