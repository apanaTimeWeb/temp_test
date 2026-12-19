// RESPONSIBILITY: Strict Rule 11 URL config for admin_shifts_management (only _ROUTES and _API exports).

export const ADMIN_SHIFTS_MANAGEMENT_ROUTES = {
  ROOT: '/admin/admin_shifts/shifts_management',
} as const;

export const ADMIN_SHIFTS_MANAGEMENT_API = {
  LIST: '/api/v1/admin/shifts',
  BY_ID: (shiftId: string) => `/api/v1/admin/shifts/${encodeURIComponent(shiftId)}`,
} as const;
