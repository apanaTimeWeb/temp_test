// RESPONSIBILITY: Notification category constants owned by admin_communication / communication_notification_center.
import type { AdminCommunicationNotificationCategory } from '@/app/frontend_admin/admin_communication/communication_notification_center/types/AdminCommunicationNotificationCenterTypes';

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
  { id: 'High Only', labelKey: 'FILTER_HIGH_PRIORITY_ONLY', icon: '🔴' },
];
