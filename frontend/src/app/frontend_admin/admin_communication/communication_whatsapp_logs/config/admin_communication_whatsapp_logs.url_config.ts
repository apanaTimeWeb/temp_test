

/**
 * Canonical UI/API contract for admin_communication_whatsapp_logs.
 * UI routes are source-verified; API operations remain explicitly unverified unless stated below.
 */
export const ADMIN_COMMUNICATION_WHATSAPP_LOGS_ROUTES = {
  ROOT: '/admin/admin_communication/communication_whatsapp_logs',
} as const;

export const ADMIN_COMMUNICATION_WHATSAPP_LOGS_API = {
  LIST: '/api/v1/admin/communication/whatsapp/logs',
  UPDATE_STATUS: (id: string) => `/api/v1/admin/communication/whatsapp/logs/${encodeURIComponent(id)}/status`,
} as const;

/** Preserves the existing canonical route export without creating a re-export facade. */
export const ADMIN_COMMUNICATION_WHATSAPP_LOGS_CANONICAL_ROUTE = ADMIN_COMMUNICATION_WHATSAPP_LOGS_ROUTES.ROOT;

export const ADMIN_COMMUNICATION_WHATSAPP_LOG_TYPE_LABEL: Record<string, string> = {
  welcome: 'WHATSAPP_TYPE_WELCOME',
  fee_reminder: 'WHATSAPP_TYPE_FEE_REMINDER',
  receipt: 'WHATSAPP_TYPE_RECEIPT',
  notice: 'WHATSAPP_TYPE_NOTICE',
  renewal: 'WHATSAPP_TYPE_RENEWAL',
};

export const ADMIN_COMMUNICATION_WHATSAPP_LOG_STATUS_LABEL: Record<string, string> = {
  Pending: 'WHATSAPP_STATUS_PENDING',
  Sent: 'WHATSAPP_STATUS_SENT',
  Delivered: 'WHATSAPP_STATUS_DELIVERED',
  Failed: 'WHATSAPP_STATUS_FAILED',
};
