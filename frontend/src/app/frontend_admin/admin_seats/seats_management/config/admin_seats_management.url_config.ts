export const ADMIN_SEATS_MANAGEMENT_ROUTES = {
  ROOT: '/admin/admin_seats/seats_management',
} as const;

export const ADMIN_SEATS_MANAGEMENT_API = {
  LIST: '/api/v1/admin/seats',
  SHIFTS: '/api/v1/admin/seats/shifts',
  BY_ID: (seatId: string) => `/api/v1/admin/seats/${encodeURIComponent(seatId)}`,
} as const;
