'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 notifications & members -> notification_center.api -> backend.

import {
  clearAllManagerNotifications,
  fetchManagerNotificationMembers,
  fetchManagerNotifications,
  markManagerNotificationRead,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/api/manager_communication_notification_center.api';
import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_notification_center/api/manager_communication_notification_center.query_keys';
import type { SystemNotificationItem } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterAlertCard';
import type { ManagerCommunicationNotificationCenterNotificationHistoryRow } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

export function useManagerMyNotificationsData(libraryId?: string) {
  const queryClient = useQueryClient();
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const readKeyRef = useRef<{ id: string; key: string } | null>(null);
  const clearAllKeyRef = useRef<string | null>(null);
  const listKey = MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.list(libraryId);

  const query = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerNotifications();
      if (!res.success) {
        const msg = res.message || 'Failed to load notifications.';
        toast.error(msg, { id: 'manager-notif-fetch-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  const notificationList = useMemo<SystemNotificationItem[]>(() => {
    const rows = query.data ?? [];
    return rows
      .filter((row) => !dismissedIds.includes(row.id))
      .map((row) => ({
        id: row.id,
        title: row.title,
        desc: row.message ?? row.body ?? row.desc ?? '',
        time: row.createdAt ?? row.time ?? '',
        icon: Bell,
        borderClass: 'border-l-4 border-l-success',
        badgeClass: 'bg-success-bg text-success border-success',
        iconBox: 'bg-success-bg text-success border-success',
        activeFill: 'border-success',
        activeGlowClass: 'mnc-alert--emerald',
        tag: row.category,
        category: (['admissions', 'maintenance', 'security'].includes(row.category.toLowerCase())
          ? row.category.toLowerCase()
          : 'admissions') as SystemNotificationItem['category'],
        isRead: row.isRead,
      }));
  }, [query.data, dismissedIds]);

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!readKeyRef.current || readKeyRef.current.id !== id) {
        readKeyRef.current = { id, key: createIdempotencyKey() };
      }
      const res = await markManagerNotificationRead(id, readKeyRef.current.key);
      if (!res.success) throw new Error(res.message || 'Failed to update notification status');
      return res.data;
    },
    onSuccess: async (_data, id) => {
      readKeyRef.current = null;
      toast.info('Updated notification status', { id: `manager-notif-read-${id}` });
      await queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update notification status', {
        id: 'manager-notif-read-error',
      });
    },
  });

  const clearAllMutation = useMutation({
    mutationFn: async () => {
      if (!clearAllKeyRef.current) clearAllKeyRef.current = createIdempotencyKey();
      const res = await clearAllManagerNotifications(clearAllKeyRef.current);
      if (!res.success) throw new Error(res.message || 'Failed to mark all notifications as read');
      return res.data;
    },
    onSuccess: async () => {
      clearAllKeyRef.current = null;
      toast.success('All system notifications marked as read', { id: 'manager-notif-mark-all-read' });
      await queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to mark all notifications as read', {
        id: 'manager-notif-clear-error',
      });
    },
  });

  const toggleRead = useCallback((id: string) => markReadMutation.mutateAsync(id), [markReadMutation]);
  const markAllRead = useCallback(() => clearAllMutation.mutateAsync(), [clearAllMutation]);
  const dismissNotification = useCallback((id: string) => {
    setDismissedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    toast.success('Notification dismissed', { id: `manager-notif-dismiss-${id}` });
  }, []);

  return { notificationList, toggleRead, markAllRead, dismissNotification, isLoading: query.isLoading };
}

export function useManagerNotificationHistoryData(libraryId?: string) {
  const query = useQuery({
    queryKey: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.list(libraryId),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerNotifications();
      if (!res.success) {
        toast.error(res.message || 'Failed to load notification history.', { id: 'manager-notif-history-fetch-error' });
        throw new Error(res.message || 'Failed to load notification history.');
      }
      return res.data as unknown as ManagerCommunicationNotificationCenterNotificationHistoryRow[];
    },
  });
  return query.data ?? [];
}

export function useManagerNotificationMemberOptions(libraryId?: string) {
  const query = useQuery({
    queryKey: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.members(libraryId),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetchManagerNotificationMembers();
      if (!res.success) throw new Error(res.message || 'Failed to load members.');
      return res.data;
    },
  });
  return query.data ?? [];
}
