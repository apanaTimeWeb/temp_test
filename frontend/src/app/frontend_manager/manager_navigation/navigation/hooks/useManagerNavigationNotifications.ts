'use client';

import {
  clearAllManagerHeaderNotifications,
  fetchManagerHeaderNotifications,
  markManagerHeaderNotificationRead,
} from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.api';
import type { ManagerHeaderNotificationItem } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNotificationsPopover';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

const DEMO_HEADER_NOTIFICATIONS: ManagerHeaderNotificationItem[] = [
  { id: 'mgr-notif-1', title: 'Desk Admission Approval', description: 'New student admission registered for Desk #22 (Morning Shift).', time: '15m ago', category: 'Members', priority: 'high', read: false, branch: 'Central Library' },
  { id: 'mgr-notif-2', title: 'Daily Cash Handover', description: 'Shift closing cash handover pending counter verification.', time: '1h ago', category: 'Settlement', priority: 'high', read: false, branch: 'Central Library' },
  { id: 'mgr-notif-3', title: 'Desk Maintenance Ticket', description: 'Locker #08 latch fix marked resolved by technician.', time: '2h ago', category: 'Maintenance', priority: 'medium', read: false, branch: 'Central Library' },
  { id: 'mgr-notif-4', title: 'Member Attendance Notice', description: 'Biometric scan sync completed for Morning Shift.', time: '1d ago', category: 'Attendance', priority: 'info', read: true, branch: 'Central Library' },
];

function mapNotifications(data: unknown): ManagerHeaderNotificationItem[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return (rows as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id ?? ''),
    title: String(row.title ?? ''),
    description: String(row.message ?? row.body ?? row.description ?? ''),
    time: String(row.createdAt ?? row.time ?? ''),
    category: String(row.category ?? 'General'),
    priority: (['high', 'medium', 'info'].includes(String(row.priority ?? '').toLowerCase())
      ? String(row.priority).toLowerCase()
      : 'info') as ManagerHeaderNotificationItem['priority'],
    read: Boolean(row.isRead ?? row.read),
    branch: String(row.branchName ?? row.branch ?? 'Branch'),
  }));
}

/** Manages live header notifications, unread counts, and mark-read mutations. */
export function useManagerNavigationNotifications() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [notifications, setNotifications] = useState<ManagerHeaderNotificationItem[]>(() =>
    isDemoMode ? DEMO_HEADER_NOTIFICATIONS : [],
  );

  const loadNotifications = useCallback(async (isActive?: () => boolean) => {
    try {
      const res = await fetchManagerHeaderNotifications();
      if (isActive && !isActive()) return;
      if (!res.success) {
        toast.error(res.message || 'Failed to load notifications', { id: 'manager-header-notif-load-error' });
        return;
      }
      setNotifications(mapNotifications(res.data));
    } catch (err) {
      if (isActive && !isActive()) return;
      setNotifications([]);
      toast.error(err instanceof Error ? err.message : 'Failed to load notifications', {
        id: 'manager-header-notif-load-error',
      });
    }
  }, []);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void loadNotifications(() => active);
    return () => { active = false; };
  }, [isDemoMode, loadNotifications]);

  const markAllAsRead = useCallback(async () => {
    if (!isDemoMode) {
      try {
        const res = await clearAllManagerHeaderNotifications(createIdempotencyKey());
        if (!res.success) {
          toast.error(res.message || 'Failed to mark notifications as read', { id: 'manager-header-notif-clear-error' });
          return;
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to mark notifications as read', {
          id: 'manager-header-notif-clear-error',
        });
        return;
      }
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    toast.success('All notifications marked as read', { id: 'manager-header-mark-all-read' });
    if (!isDemoMode) void loadNotifications();
  }, [isDemoMode, loadNotifications]);

  const markAsRead = useCallback(
    async (id: string) => {
      if (!isDemoMode) {
        try {
          const res = await markManagerHeaderNotificationRead(id, createIdempotencyKey());
          if (!res.success) {
            toast.error(res.message || 'Failed to mark notification as read', { id: 'manager-header-notif-read-error' });
            return;
          }
        } catch (err) {
          toast.error(err instanceof Error ? err.message : 'Failed to mark notification as read', {
            id: 'manager-header-notif-read-error',
          });
          return;
        }
      }
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      if (!isDemoMode) void loadNotifications();
    },
    [isDemoMode, loadNotifications],
  );

  return {
    notifications,
    unreadCount: notifications.filter((n) => !n.read).length,
    markAllAsRead,
    markAsRead,
  };
}
