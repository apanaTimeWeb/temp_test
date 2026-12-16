import type {
  NotificationCategory,
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationPriority,
  NotificationTargetAccount,
  NotificationTemplate,
  SuperadminCommunicationNotificationCategoryOption,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';

export const NOTIFICATION_CHANNELS: ReadonlyArray<{
  id: NotificationChannel;
  label: string;
  icon: string;
  badgeClass: string;
}> = [
  { id: 'EMAIL', label: 'Email', icon: 'Mail', badgeClass: 'bg-info-bg text-info-text border border-border' },
  { id: 'SMS', label: 'SMS', icon: 'MessageSquare', badgeClass: 'bg-success-bg text-success-text border border-border' },
  { id: 'WHATSAPP', label: 'WhatsApp', icon: 'PhoneCall', badgeClass: 'bg-primary-subtle text-primary-text border border-border' },
] as const;

export const NOTIFICATION_STATUS_CONFIG: Record<
  NotificationDeliveryStatus,
  { label: string; bg: string; text: string; border: string; icon: string }
> = {
  DELIVERED: {
    label: 'Delivered',
    bg: 'bg-success-bg',
    text: 'text-success-text',
    border: 'border-border',
    icon: 'CheckCheck',
  },
  SENT: {
    label: 'Sent',
    bg: 'bg-info-bg',
    text: 'text-info-text',
    border: 'border-border',
    icon: 'Send',
  },
  PENDING: {
    label: 'Pending',
    bg: 'bg-warning-bg',
    text: 'text-warning-text',
    border: 'border-border',
    icon: 'Clock',
  },
  FAILED: {
    label: 'Failed',
    bg: 'bg-danger-bg',
    text: 'text-danger-text',
    border: 'border-border',
    icon: 'AlertCircle',
  },
  BOUNCED: {
    label: 'Bounced',
    bg: 'bg-purple-bg',
    text: 'text-purple-text',
    border: 'border-border',
    icon: 'AlertTriangle',
  },
};

export const NOTIFICATION_PRIORITY_CONFIG: Record<
  NotificationPriority,
  { label: string; badgeClass: string; icon: string }
> = {
  LOW: { label: 'Low', badgeClass: 'bg-surface text-text-secondary border border-border', icon: '🟢' },
  NORMAL: { label: 'Normal', badgeClass: 'bg-info-bg text-info-text border border-border', icon: '🔵' },
  HIGH: { label: 'High', badgeClass: 'bg-warning-bg text-warning-text border border-border', icon: '🟡' },
  URGENT: { label: 'Urgent', badgeClass: 'bg-danger-bg text-danger-text border border-border', icon: '🔴' },
};

/** Pre-configured target library accounts for account-specific dispatch */
export const TARGET_LIBRARY_ACCOUNTS: NotificationTargetAccount[] = [
  { id: 'lib-001', name: 'Central Apex Library', code: 'CAL-HQ', email: 'admin@apexlibrary.in', phone: '+919876543210', planName: 'Enterprise SaaS', branchCount: 8, status: 'ACTIVE' },
  { id: 'lib-002', name: 'City Central Reading Lounge', code: 'CCRL-01', email: 'director@citylounge.com', phone: '+919811223344', planName: 'Growth Plan', branchCount: 3, status: 'ACTIVE' },
  { id: 'lib-003', name: 'Knowledge Hub Study Rooms', code: 'KHUB-09', email: 'owner@knowledgehub.org', phone: '+919822334455', planName: 'Starter Pro', branchCount: 1, status: 'ACTIVE' },
  { id: 'lib-004', name: 'Prism Quiet Study Library', code: 'PRISM-02', email: 'billing@prismlib.in', phone: '+919833445566', planName: 'Standard Plan', branchCount: 2, status: 'TRIAL' },
  { id: 'lib-005', name: 'Metro Digital Library & Coworking', code: 'METRO-05', email: 'contact@metrolib.com', phone: '+919844556677', planName: 'Enterprise SaaS', branchCount: 5, status: 'SUSPENDED' },
];

/** The 10 Mandated System Notification Templates with full Email, SMS, WhatsApp copies */
// Mandated templates extracted to sub-constants file for file size compliance (< 300 lines)
export { MANDATED_NOTIFICATION_TEMPLATES } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/constants/SuperadminCommunicationNotificationCenterTemplatesConstants';

export const SUPERADMIN_COMMUNICATION_NOTIFICATION_FILTERS: SuperadminCommunicationNotificationCategoryOption[] = [
  { id: 'All', labelKey: 'COPY.NOTIFICATION_CATEGORY_ALL', icon: '🔔' },
  { id: 'Finance', labelKey: 'COPY.NOTIFICATION_CATEGORY_FINANCE', icon: '💰' },
  { id: 'CRM', labelKey: 'COPY.NOTIFICATION_CATEGORY_CRM', icon: '📞' },
  { id: 'Operations', labelKey: 'COPY.NOTIFICATION_CATEGORY_OPERATIONS', icon: '🪑' },
  { id: 'Attendance', labelKey: 'COPY.NOTIFICATION_CATEGORY_ATTENDANCE', icon: '📅' },
  { id: 'High Only', labelKey: 'COPY.NOTIFICATION_CATEGORY_HIGH_ONLY', icon: '🔴' },
];

export const SUPERADMIN_COMMUNICATION_NOTIFICATION_ICON_CLASS: Readonly<Record<string, string>> = {
  Finance: 'eng-notif-icon--finance',
  CRM: 'eng-notif-icon--crm',
  Operations: 'eng-notif-icon--ops',
  Attendance: 'eng-notif-icon--attend',
};
