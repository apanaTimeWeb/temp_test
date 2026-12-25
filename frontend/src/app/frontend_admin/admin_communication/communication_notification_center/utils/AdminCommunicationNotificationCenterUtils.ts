import { format,isBefore,isValid,parseISO,startOfDay } from 'date-fns';

import type { AdminCommunicationNotification,AdminCommunicationNotificationCategory } from '@/app/frontend_admin/admin_communication/communication_notification_center/types/AdminCommunicationNotificationCenterTypes';

/** Applies the notification-center category or high-priority filter without mutating its input. */
export function filterAdminCommunicationNotifications(
  notifications: readonly AdminCommunicationNotification[],
  category: AdminCommunicationNotificationCategory,
): AdminCommunicationNotification[] {
  if (category === 'All') return [...notifications];
  if (category === 'High Only') return notifications.filter((notification) => notification.priority === 'High' || notification.priority === 'Urgent');
  return notifications.filter((notification) => notification.category === category);
}

/** Returns a copy with every notification marked read; safe for immutable React state updates. */
export function markAdminCommunicationNotificationsRead(
  notifications: readonly AdminCommunicationNotification[],
): AdminCommunicationNotification[] {
  return notifications.map((notification) => notification.read ? notification : { ...notification, read: true });
}

export function countUnreadAdminCommunicationNotifications(
  notifications: readonly AdminCommunicationNotification[],
): number {
  return notifications.reduce((count, notification) => count + (notification.read ? 0 : 1), 0);
}

/** Allows only single-slash internal /admin/ paths without backslashes, whitespace, control chars, or protocol-relative redirects. */
export function isSafeAdminNotificationLink(link: string | null | undefined): boolean {
  if (!link) return false;
  const trimmed = link.trim();
  if (!trimmed.startsWith('/admin/')) return false;
  if (/^\/admin\/\//.test(trimmed)) return false;
  if (/[\\\s\u0000-\u001f\u007f]/.test(trimmed)) return false;
  return true;
}

export type AdminCommunicationNoticeStatus = 'Active' | 'Expired' | 'Unknown';

/** Date-only notices remain active through their stated local calendar day. */
export function getAdminCommunicationNoticeStatus(validTill: string, now = new Date()): AdminCommunicationNoticeStatus {
  const datePart = validTill.slice(0, 10);
  const expiryDate = parseISO(datePart);
  if (datePart.length !== 10 || !isValid(expiryDate) || format(expiryDate, 'yyyy-MM-dd') !== datePart) return 'Unknown';
  return isBefore(expiryDate, startOfDay(now)) ? 'Expired' : 'Active';
}

/** Formats an ISO timestamp into local date and time without truncating UTC calendar dates. */
export function formatAdminNotificationDateTime(raw: unknown, locale = 'en-IN'): string {
  const text = String(raw ?? '').trim();
  if (!text) return '—';
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return text.slice(0, 10) || '—';
  try {
    return new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(parsed);
  } catch {
    return text.slice(0, 10) || '—';
  }
}
