// RESPONSIBILITY: Notification category, HTTP status, and structural skeleton constants owned by admin_communication / communication_notification_center.
import type { AdminCommunicationNotificationCategory } from '@/app/frontend_admin/admin_communication/communication_notification_center/types/AdminCommunicationNotificationCenterTypes';
import { StatusCodes } from 'http-status-codes';

export const ADMIN_COMMUNICATION_NOTIFICATION_CATEGORIES: ReadonlyArray<{
  id: AdminCommunicationNotificationCategory;
  labelKey: string;
  icon: string;
}> = [
  { id: 'All', labelKey: 'FILTER_ALL_NOTIFICATIONS', icon: '🔔' },
  { id: 'Finance', labelKey: 'FILTER_FINANCE', icon: '💰' },
  { id: 'CRM', labelKey: 'FILTER_CRM', icon: '📞' },
  { id: 'Operations', labelKey: 'FILTER_OPERATIONS', icon: '🪑' },
  { id: 'Attendance', labelKey: 'FILTER_ATTENDANCE', icon: '📅' },
  { id: 'General', labelKey: 'FILTER_GENERAL', icon: '📌' },
  { id: 'Platform Notice', labelKey: 'FILTER_PLATFORM_NOTICE', icon: '📢' },
  { id: 'High Only', labelKey: 'FILTER_HIGH_PRIORITY_ONLY', icon: '🔴' },
];

export const ADMIN_COMMUNICATION_NOTIFICATION_CENTER_HTTP_STATUS = {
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

export const ADMIN_COMMUNICATION_NOTIFICATION_CENTER_SKELETON_KPIS = [
  'notif-skel-kpi-1',
  'notif-skel-kpi-2',
  'notif-skel-kpi-3',
  'notif-skel-kpi-4',
] as const;

export const ADMIN_COMMUNICATION_NOTIFICATION_CENTER_SKELETON_ROWS = [
  'notif-skel-row-1',
  'notif-skel-row-2',
  'notif-skel-row-3',
  'notif-skel-row-4',
] as const;
