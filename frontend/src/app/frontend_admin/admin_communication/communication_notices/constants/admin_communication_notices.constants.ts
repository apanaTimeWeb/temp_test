// RESPONSIBILITY: HTTP status and structural skeleton constants owned by admin_communication / communication_notices.

export const ADMIN_COMMUNICATION_NOTICES_HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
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
