import { StatusCodes } from 'http-status-codes';

// RESPONSIBILITY: HTTP status and structural skeleton constants owned by admin_settings / settings_branches.

export const ADMIN_SETTINGS_BRANCHES_HTTP_STATUS = {
  OK: StatusCodes.OK,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
} as const;

export const ADMIN_SETTINGS_BRANCHES_SKELETON_ROWS = [
  'branch-skel-row-1',
  'branch-skel-row-2',
  'branch-skel-row-3',
  'branch-skel-row-4',
] as const;
