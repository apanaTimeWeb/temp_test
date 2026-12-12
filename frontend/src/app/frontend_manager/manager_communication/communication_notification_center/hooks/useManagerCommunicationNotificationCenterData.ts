'use client';
// DATA FLOW: communication_notification_center sections -> these hooks -> notification_center.api -> backend; surfaces errors & reconciles read state.

import {
  clearAllManagerNotifications,
  fetchManagerNotifications,
  markManagerNotificationRead,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/api/manager_communication_notification_center.api';
import type { SystemNotificationItem } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterAlertCard';
import {
  MANAGER_COMMUNICATION_SAMPLE_NOTIFICATION_HISTORY,
  type ManagerCommunicationNotificationCenterNotificationHistoryRow,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/hooks/ManagerCommunicationNotificationCenterDemoRepository';
import { AlertTriangle, Bell, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

function extractRows(data: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(data)) return data as Array<Record<string, unknown>>;
  return data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
    ? ((data as { items: unknown[] }).items as Array<Record<string, unknown>>)
    : [];
}

export function useManagerMyNotificationsData(isDemoMode: boolean) {
  const tManagerUi = useTranslations('manager.manager_notification_center.ui');
  const [notificationList, setNotificationList] = useState<SystemNotificationItem[]>(() => (isDemoMode ? [
    {
      id: 'notif-1', title: tManagerUi('sample_notification_student_enrollment_title'), desc: tManagerUi('sample_notification_student_enrollment_desc'),
      time: tManagerUi('sample_notification_time_ten_minutes_ago'), icon: Bell, borderClass: 'border-l-4 border-l-emerald-500',
      badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30', iconBox: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      activeFill: 'border-emerald-500', activeGlowClass: 'mnc-alert--emerald', tag: 'Admissions', category: 'admissions', isRead: false,
    },
    {
      id: 'notif-2', title: tManagerUi('sample_notification_server_maintenance_title'), desc: tManagerUi('sample_notification_server_maintenance_desc'),
      time: tManagerUi('sample_notification_time_two_hours_ago'), icon: AlertTriangle, borderClass: 'border-l-4 border-l-amber-500',
      badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30', iconBox: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      activeFill: 'border-amber-500', activeGlowClass: 'mnc-alert--amber', tag: 'Maintenance', category: 'maintenance', isRead: false,
    },
    {
      id: 'notif-3', title: tManagerUi('sample_notification_payment_gateway_title'), desc: tManagerUi('sample_notification_payment_gateway_desc'),
      time: tManagerUi('sample_notification_time_yesterday'), icon: ShieldAlert, borderClass: 'border-l-4 border-l-rose-500',
      badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30', iconBox: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
      activeFill: 'border-rose-500', activeGlowClass: 'mnc-alert--rose', tag: 'Security & Billing', category: 'security', isRead: false,
    },
  ] : []));

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerNotifications()
      .then((res) => {
        if (!active) return;
        if (!res.success) { toast.error(res.message || 'Failed to load notifications.', { id: 'manager-notif-fetch-error' }); return; }
        setNotificationList(extractRows(res.data).map((row) => ({
          id: String(row.id ?? ''),
          title: String(row.title ?? ''),
          desc: String(row.message ?? row.body ?? row.desc ?? ''),
          time: String(row.createdAt ?? row.time ?? ''),
          icon: Bell,
          borderClass: 'border-l-4 border-l-emerald-500',
          badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
          iconBox: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
          activeFill: 'border-emerald-500',
          activeGlowClass: 'mnc-alert--emerald',
          tag: String(row.category ?? 'General'),
          category: (['admissions', 'maintenance', 'security'].includes(String(row.category ?? '').toLowerCase()) ? String(row.category).toLowerCase() : 'admissions') as SystemNotificationItem['category'],
          isRead: Boolean(row.isRead),
        })));
      })
      .catch((err) => {
        if (active) { setNotificationList([]); toast.error(err instanceof Error ? err.message : 'Failed to load notifications.', { id: 'manager-notif-fetch-error' }); }
      });
    return () => { active = false; };
  }, [isDemoMode]);

  const toggleRead = useCallback(async (id: string) => {
    if (!isDemoMode) {
      try {
        const res = await markManagerNotificationRead(id);
        if (!res.success) { toast.error(res.message || 'Failed to update notification status', { id: 'manager-notif-read-error' }); return; }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update notification status', { id: 'manager-notif-read-error' });
        return;
      }
    }
    setNotificationList((prev) => prev.map((item) => {
      if (item.id !== id) return item;
      const nextState = !item.isRead;
      toast.info(nextState ? 'Marked as read' : 'Marked as unread', { id: `manager-notif-read-${id}` });
      return { ...item, isRead: nextState };
    }));
  }, [isDemoMode]);

  const markAllRead = useCallback(async () => {
    if (!isDemoMode) {
      try {
        const res = await clearAllManagerNotifications();
        if (!res.success) { toast.error(res.message || 'Failed to mark all notifications as read', { id: 'manager-notif-clear-error' }); return; }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to mark all notifications as read', { id: 'manager-notif-clear-error' });
        return;
      }
    }
    setNotificationList((prev) => prev.map((item) => ({ ...item, isRead: true })));
    toast.success('All system notifications marked as read', { id: 'manager-notif-mark-all-read' });
  }, [isDemoMode]);

  const dismissNotification = useCallback((id: string) => {
    setNotificationList((prev) => prev.filter((item) => item.id !== id));
    toast.success('Notification dismissed', { id: `manager-notif-dismiss-${id}` });
  }, []);

  return { notificationList, toggleRead, markAllRead, dismissNotification };
}

export function useManagerNotificationHistoryData(isDemoMode: boolean) {
  const [liveHistory, setLiveHistory] = useState<ManagerCommunicationNotificationCenterNotificationHistoryRow[]>([]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerNotifications()
      .then((res) => {
        if (!active) return;
        if (!res.success) { toast.error(res.message || 'Failed to load notification history.', { id: 'manager-notif-history-fetch-error' }); return; }
        setLiveHistory(extractRows(res.data) as unknown as ManagerCommunicationNotificationCenterNotificationHistoryRow[]);
      })
      .catch((err) => {
        if (active) { setLiveHistory([]); toast.error(err instanceof Error ? err.message : 'Failed to load notification history.', { id: 'manager-notif-history-fetch-error' }); }
      });
    return () => { active = false; };
  }, [isDemoMode]);

  return isDemoMode ? MANAGER_COMMUNICATION_SAMPLE_NOTIFICATION_HISTORY : liveHistory;
}
