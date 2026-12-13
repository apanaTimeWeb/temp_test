'use client';
// DATA FLOW: communication_notification_center sections -> these hooks -> notification_center.api -> backend; surfaces errors & reconciles read state.

import {
  clearAllManagerNotifications,
  fetchManagerNotificationMembers,
  fetchManagerNotifications,
  markManagerNotificationRead,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/api/manager_communication_notification_center.api';
import type { SystemNotificationItem } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterAlertCard';
import type {
  ManagerCommunicationNotificationCenterMemberOption,
  ManagerCommunicationNotificationCenterNotificationHistoryRow,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { Bell } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

function extractRows(data: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(data)) return data as Array<Record<string, unknown>>;
  return data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
    ? ((data as { items: unknown[] }).items as Array<Record<string, unknown>>)
    : [];
}

export function useManagerMyNotificationsData() {
  const [notificationList, setNotificationList] = useState<SystemNotificationItem[]>([]);

  useEffect(() => {
    let active = true;
    void fetchManagerNotifications()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load notifications.', { id: 'manager-notif-fetch-error' });
          return;
        }
        setNotificationList(
          extractRows(res.data).map((row) => ({
            id: String(row.id ?? ''),
            title: String(row.title ?? ''),
            desc: String(row.message ?? row.body ?? row.desc ?? ''),
            time: String(row.createdAt ?? row.time ?? ''),
            icon: Bell,
            borderClass: 'border-l-4 border-l-success',
            badgeClass: 'bg-success/15 text-success border-success/30',
            iconBox: 'bg-success/10 text-success border-success/20',
            activeFill: 'border-success',
            activeGlowClass: 'mnc-alert--emerald',
            tag: String(row.category ?? 'General'),
            category: (['admissions', 'maintenance', 'security'].includes(String(row.category ?? '').toLowerCase())
              ? String(row.category).toLowerCase()
              : 'admissions') as SystemNotificationItem['category'],
            isRead: Boolean(row.isRead),
          })),
        );
      })
      .catch((err) => {
        if (active) {
          setNotificationList([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load notifications.', {
            id: 'manager-notif-fetch-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleRead = useCallback(async (id: string) => {
    try {
      const res = await markManagerNotificationRead(id);
      if (!res.success) {
        toast.error(res.message || 'Failed to update notification status', { id: 'manager-notif-read-error' });
        return;
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update notification status', {
        id: 'manager-notif-read-error',
      });
      return;
    }
    setNotificationList((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextState = !item.isRead;
        toast.info(nextState ? 'Marked as read' : 'Marked as unread', { id: `manager-notif-read-${id}` });
        return { ...item, isRead: nextState };
      }),
    );
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      const res = await clearAllManagerNotifications();
      if (!res.success) {
        toast.error(res.message || 'Failed to mark all notifications as read', { id: 'manager-notif-clear-error' });
        return;
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to mark all notifications as read', {
        id: 'manager-notif-clear-error',
      });
      return;
    }
    setNotificationList((prev) => prev.map((item) => ({ ...item, isRead: true })));
    toast.success('All system notifications marked as read', { id: 'manager-notif-mark-all-read' });
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotificationList((prev) => prev.filter((item) => item.id !== id));
    toast.success('Notification dismissed', { id: `manager-notif-dismiss-${id}` });
  }, []);

  return { notificationList, toggleRead, markAllRead, dismissNotification };
}

export function useManagerNotificationHistoryData() {
  const [liveHistory, setLiveHistory] = useState<ManagerCommunicationNotificationCenterNotificationHistoryRow[]>([]);

  useEffect(() => {
    let active = true;
    void fetchManagerNotifications()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load notification history.', {
            id: 'manager-notif-history-fetch-error',
          });
          return;
        }
        setLiveHistory(
          extractRows(res.data) as unknown as ManagerCommunicationNotificationCenterNotificationHistoryRow[],
        );
      })
      .catch((err) => {
        if (active) {
          setLiveHistory([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load notification history.', {
            id: 'manager-notif-history-fetch-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return liveHistory;
}

export function useManagerNotificationMemberOptions() {
  const [members, setMembers] = useState<ManagerCommunicationNotificationCenterMemberOption[]>([]);

  useEffect(() => {
    let active = true;
    void fetchManagerNotificationMembers()
      .then((res) => {
        if (!active || !res.success || !res.data) return;
        setMembers(
          extractRows(res.data).map((row) => ({
            id: String(row.memberCode ?? row.id ?? ''),
            name: String(row.name ?? 'Member'),
            phone: String(row.phone ?? ''),
            seat: typeof row.seatCode === 'string' ? row.seatCode : typeof row.seat === 'string' ? row.seat : undefined,
            status: String(row.status ?? 'Active'),
          })),
        );
      })
      .catch(() => {
        if (active) setMembers([]);
      });
    return () => {
      active = false;
    };
  }, []);

  return members;
}
