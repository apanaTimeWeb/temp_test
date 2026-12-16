import { ADMIN_SEAT_MATRIX_ROOT as HOST_ADMIN_SEAT_MATRIX_ROOT } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/applicationInfrastructureAdminRouteConstants';

/** Canonical route and API contract for admin_seats_matrix; API entries are source-observed only. */
export const ADMIN_SEATS_MATRIX_ROUTES = {
  ROOT: "/admin/admin_seats/seats_matrix",
} as const;

export const ADMIN_SEATS_MATRIX_API = {
  LIST: '/api/v1/admin/seats_shifts_lockers/seat-matrix',
} as const;

/** Backward-compatible route constant for existing consumers. */
export const ADMIN_SEATS_MATRIX_CANONICAL_ROUTE = '/admin/admin_seats/seats_matrix' as const;


export const ADMIN_SEAT_MATRIX_ROOT = HOST_ADMIN_SEAT_MATRIX_ROOT;
export const ADMIN_SEAT_MATRIX_API_SEAT_MATRIX = '/api/v1/admin/seats_shifts_lockers/seat-matrix' as const;
export const ADMIN_SEAT_MATRIX_URLS = {
  ROOT: ADMIN_SEAT_MATRIX_ROOT,
  SEAT_MATRIX: ADMIN_SEAT_MATRIX_API_SEAT_MATRIX,
  OPTIONS: `${ADMIN_SEAT_MATRIX_API_SEAT_MATRIX}/options`,
  SEAT_STATUS: (seatId: string) => `${ADMIN_SEAT_MATRIX_API_SEAT_MATRIX}/${encodeURIComponent(seatId)}/status`,
  SEAT_ALLOCATE: (seatId: string) => `${ADMIN_SEAT_MATRIX_API_SEAT_MATRIX}/${encodeURIComponent(seatId)}/allocate`,
  SEAT_VACATE: (seatId: string) => `${ADMIN_SEAT_MATRIX_API_SEAT_MATRIX}/${encodeURIComponent(seatId)}/vacate`,
  SEAT_SHIFT: (seatId: string) => `${ADMIN_SEAT_MATRIX_API_SEAT_MATRIX}/${encodeURIComponent(seatId)}/shift`,
  SEATS: '/api/v1/admin/seats_shifts_lockers/seat-matrix/seats',
} as const;

export const ADMIN_SEAT_MATRIX_STATUS = {
  FREE: "free",
  OCCUPIED: "occupied",
  EXPIRING: "expiring",
  MAINTENANCE: "maintenance",
} as const;

export const ADMIN_SEAT_MATRIX_SHIFTS = ["All", "Morning", "Afternoon", "Evening", "Night", "Full Day"] as const;
export const ADMIN_SEAT_MATRIX_SEAT_STATUS_BADGE_CLASS = {
  Working: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs font-medium border-success-text bg-success-bg text-success-text',
  Maintenance: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs font-medium border-warning-text bg-warning-bg text-warning-text',
  Broken: 'inline-flex min-h-6 items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs font-medium border-danger-text bg-danger-bg text-danger-text',
} as const;

export type AdminSeatMatrixSeatStatus =
  keyof typeof ADMIN_SEAT_MATRIX_SEAT_STATUS_BADGE_CLASS;
