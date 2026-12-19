// RESPONSIBILITY: HTTP status and structural skeleton constants owned by admin_settings / settings_support.

export const ADMIN_SETTINGS_SUPPORT_HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ADMIN_SETTINGS_SUPPORT_SKELETON_ROWS = [
  'support-skel-row-1',
  'support-skel-row-2',
  'support-skel-row-3',
  'support-skel-row-4',
] as const;
