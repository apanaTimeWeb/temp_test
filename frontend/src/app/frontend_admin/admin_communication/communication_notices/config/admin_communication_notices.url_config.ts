/**
 * Canonical UI/API contract for admin_communication_notices.
 */
export const ADMIN_COMMUNICATION_NOTICES_ROUTES = {
  ROOT: '/admin/admin_communication/communication_notices',
} as const;

export const ADMIN_COMMUNICATION_NOTICES_API = {
  LIST: '/api/v1/admin/communication/notices',
  CREATE: '/api/v1/admin/communication/notices',
  UPDATE: (id: string) => `/api/v1/admin/communication/notices/${encodeURIComponent(id)}`,
  BROADCAST: (id: string) => `/api/v1/admin/communication/notices/${encodeURIComponent(id)}/broadcast`,
  READ: (id: string) => `/api/v1/admin/communication/notices/${encodeURIComponent(id)}/read`,
  DELETE: (id: string) => `/api/v1/admin/communication/notices/${encodeURIComponent(id)}`,
} as const;
