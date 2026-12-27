

/**
 * Canonical UI/API contract for admin_communication_whatsapp_logs.
 */
export const ADMIN_COMMUNICATION_WHATSAPP_LOGS_ROUTES = {
  ROOT: '/admin/admin_communication/communication_whatsapp_logs',
} as const;

export const ADMIN_COMMUNICATION_WHATSAPP_LOGS_API = {
  LIST: '/api/v1/admin/communication/whatsapp/logs',
  SUMMARY: '/api/v1/admin/communication/whatsapp/logs/summary',
  UPDATE_STATUS: (id: string) => `/api/v1/admin/communication/whatsapp/logs/${encodeURIComponent(id)}/status`,
} as const;
