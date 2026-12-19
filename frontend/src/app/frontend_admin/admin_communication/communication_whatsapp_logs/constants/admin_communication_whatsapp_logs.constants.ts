// RESPONSIBILITY: Label key maps, HTTP status, and structural skeleton constants owned by admin_communication / communication_whatsapp_logs.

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

export const ADMIN_COMMUNICATION_WHATSAPP_LOGS_HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ADMIN_COMMUNICATION_WHATSAPP_LOGS_SKELETON_KPIS = [
  'wa-log-skel-kpi-1',
  'wa-log-skel-kpi-2',
  'wa-log-skel-kpi-3',
  'wa-log-skel-kpi-4',
] as const;

export const ADMIN_COMMUNICATION_WHATSAPP_LOGS_SKELETON_ROWS = [
  'wa-log-skel-row-1',
  'wa-log-skel-row-2',
  'wa-log-skel-row-3',
  'wa-log-skel-row-4',
  'wa-log-skel-row-5',
] as const;
