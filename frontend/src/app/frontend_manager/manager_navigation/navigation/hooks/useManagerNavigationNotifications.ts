'use client';

import {
  clearAllManagerHeaderNotifications,
  fetchManagerHeaderNotifications,
  markManagerHeaderNotificationRead,
} from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.api';
import type { ManagerHeaderNotificationItem } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNotificationsPopover';
import { createIdempotencyKey } from '@/lib/api';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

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
  const [notifications, setNotifications] = useState<ManagerHeaderNotificationItem[]>([]);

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
    let active = true;
    void loadNotifications(() => active);
    return () => { active = false; };
  }, [loadNotifications]);

  const markAllAsRead = useCallback(async () => {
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
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    toast.success('All notifications marked as read', { id: 'manager-header-mark-all-read' });
    void loadNotifications();
  }, [loadNotifications]);

  const markAsRead = useCallback(
    async (id: string) => {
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
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      void loadNotifications();
    },
    [loadNotifications],
  );

  return {
    notifications,
    unreadCount: notifications.filter((n) => !n.read).length,
    markAllAsRead,
    markAsRead,
  };
}
