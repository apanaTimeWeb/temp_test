// RESPONSIBILITY: Strict Rule 11 URL config for admin_lockers_matrix (only _ROUTES and _API exports).

const LOCKERS_API_BASE = '/api/v1/admin/seats_shifts_lockers/lockers';

export const ADMIN_LOCKERS_MATRIX_ROUTES = {
  ROOT: '/admin/admin_lockers/lockers_matrix',
} as const;

export const ADMIN_LOCKERS_MATRIX_API = {
  LIST: LOCKERS_API_BASE,
  BULK: `${LOCKERS_API_BASE}/bulk`,
  BULK_DELETE: `${LOCKERS_API_BASE}/bulk-delete`,
  BY_ID: (lockerId: string) => `${LOCKERS_API_BASE}/${encodeURIComponent(lockerId)}`,
  POLICY: `${LOCKERS_API_BASE}/policy`,
  MEMBER_PREVIEW: `${LOCKERS_API_BASE}/member-preview`,
} as const;
