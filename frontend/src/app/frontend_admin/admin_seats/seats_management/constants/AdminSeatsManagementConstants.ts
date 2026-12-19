// RESPONSIBILITY: Module-local constants, status options, HTTP status codes, and skeleton slots for admin_seats_management.

export const ADMIN_SEATS_MANAGEMENT_HTTP_STATUS = {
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

export const ADMIN_SEATS_MANAGEMENT_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;

export const ADMIN_SEATS_MANAGEMENT_SKELETON_ROWS = [
  'row-1',
  'row-2',
  'row-3',
  'row-4',
  'row-5',
  'row-6',
] as const;

export const ADMIN_SEATS_SEAT_STATUS_BADGE_CLASS = {
  Working: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-success-text bg-success-bg px-2 py-0.5 text-xs font-medium text-success-text',
  Maintenance: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-warning-text bg-warning-bg px-2 py-0.5 text-xs font-medium text-warning-text',
  Broken: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-danger-text bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger-text',
} as const;

export type AdminSeatsSeatStatus =
  keyof typeof ADMIN_SEATS_SEAT_STATUS_BADGE_CLASS;

/** Canonical status options used by form controls and filters; labels resolve through the feature locale catalog. */
export const ADMIN_SEATS_MANAGEMENT_STATUS_OPTIONS = [
  { value: 'Working', labelKey: 'working' },
  { value: 'Maintenance', labelKey: 'statusMaintenance' },
  { value: 'Broken', labelKey: 'broken' },
] as const;
