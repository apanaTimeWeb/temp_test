// RESPONSIBILITY: HTTP status and structural skeleton constants owned by admin_settings / settings_branches.

export const ADMIN_SETTINGS_BRANCHES_HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ADMIN_SETTINGS_BRANCHES_SKELETON_ROWS = [
  'branch-skel-row-1',
  'branch-skel-row-2',
  'branch-skel-row-3',
  'branch-skel-row-4',
] as const;
