// RESPONSIBILITY: Module-local constants, HTTP status codes, and visual badge maps for admin_seats_matrix.

export const ADMIN_SEATS_MATRIX_HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  REQUEST_TIMEOUT: 408,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

export const ADMIN_SEAT_MATRIX_STATUS = {
  FREE: 'free',
  OCCUPIED: 'occupied',
  EXPIRING: 'expiring',
  MAINTENANCE: 'maintenance',
} as const;

export const ADMIN_SEAT_MATRIX_SHIFTS = [
  'All',
  'Morning',
  'Afternoon',
  'Evening',
  'Night',
  'Full Day',
] as const;

export const ADMIN_SEAT_MATRIX_DEFAULT_SHIFT_OPTIONS = [
  'Morning',
  'Afternoon',
  'Evening',
  'Night',
  'Full Day',
] as const;

export const ADMIN_SEAT_MATRIX_STATUS_FILTER_OPTIONS = [
  'all',
  'free',
  'occupied',
  'expiring',
  'maintenance',
] as const;

export const ADMIN_SEATS_MATRIX_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;

export const ADMIN_SEATS_MATRIX_SKELETON_SEATS = [
  'seat-1', 'seat-2', 'seat-3', 'seat-4', 'seat-5',
  'seat-6', 'seat-7', 'seat-8', 'seat-9', 'seat-10',
  'seat-11', 'seat-12',
] as const;

export const ADMIN_SEAT_MATRIX_SEAT_STATUS_BADGE_CLASS = {
  Working: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-success-text bg-success-bg px-2 py-0.5 text-xs font-medium text-success-text',
  Maintenance: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-warning-text bg-warning-bg px-2 py-0.5 text-xs font-medium text-warning-text',
  Broken: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-danger-text bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger-text',
} as const;

export type AdminSeatMatrixSeatStatus =
  keyof typeof ADMIN_SEAT_MATRIX_SEAT_STATUS_BADGE_CLASS;

export const ADMIN_SEATS_MATRIX_UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;
