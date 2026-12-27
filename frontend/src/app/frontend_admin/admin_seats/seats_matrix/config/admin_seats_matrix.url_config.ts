// RESPONSIBILITY: Strict Rule 11 URL config for admin_seats_matrix (only _ROUTES and _API exports).

const SEAT_MATRIX_API_BASE = '/api/v1/admin/seats_shifts_lockers/seat-matrix';

export const ADMIN_SEATS_MATRIX_ROUTES = {
  ROOT: '/admin/admin_seats/seats_matrix',
} as const;

export const ADMIN_SEATS_MATRIX_API = {
  LIST: SEAT_MATRIX_API_BASE,
  OPTIONS: `${SEAT_MATRIX_API_BASE}/options`,
  SEATS: `${SEAT_MATRIX_API_BASE}/seats`,
  BULK_DELETE: `${SEAT_MATRIX_API_BASE}/seats/bulk-delete`,
  SEAT_STATUS: (seatId: string) =>
    `${SEAT_MATRIX_API_BASE}/${encodeURIComponent(seatId)}/status`,
  SEAT_ALLOCATE: (seatId: string) =>
    `${SEAT_MATRIX_API_BASE}/${encodeURIComponent(seatId)}/allocate`,
  SEAT_VACATE: (seatId: string) =>
    `${SEAT_MATRIX_API_BASE}/${encodeURIComponent(seatId)}/vacate`,
  SEAT_SHIFT: (seatId: string) =>
    `${SEAT_MATRIX_API_BASE}/${encodeURIComponent(seatId)}/shift`,
} as const;
