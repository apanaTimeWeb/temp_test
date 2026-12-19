// RESPONSIBILITY: Module-local constants for HTTP status codes and structural skeleton placeholders.

export const ADMIN_FINANCE_REFERRALS_HTTP_STATUS = {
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

export const ADMIN_FINANCE_REFERRALS_SKELETON_KPIS = [
  'referral-skel-kpi-1',
  'referral-skel-kpi-2',
  'referral-skel-kpi-3',
] as const;

export const ADMIN_FINANCE_REFERRALS_SKELETON_ROWS = [
  'referral-skel-row-1',
  'referral-skel-row-2',
  'referral-skel-row-3',
  'referral-skel-row-4',
  'referral-skel-row-5',
] as const;
