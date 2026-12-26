// RESPONSIBILITY: Label key maps, HTTP status, and structural skeleton constants owned by admin_communication / communication_whatsapp_logs.
import { StatusCodes } from 'http-status-codes';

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
  Read: 'WHATSAPP_STATUS_READ',
  Failed: 'WHATSAPP_STATUS_FAILED',
  Unknown: 'WHATSAPP_STATUS_UNKNOWN',
};

export const ADMIN_COMMUNICATION_WHATSAPP_LOGS_HTTP_STATUS = {
  OK: StatusCodes.OK,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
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
