'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 notifications & members -> notification_center.api -> backend.

import {
  clearAllManagerNotifications,
  dismissManagerNotification,
  fetchManagerNotificationMembers,
  fetchManagerNotifications,
  fetchManagerQuickTemplates,
  markManagerNotificationRead,
  sendManagerNotification,
  type SendManagerNotificationPayload,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/api/manager_communication_notification_center.api';
import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_notification_center/api/manager_communication_notification_center.query_keys';
import type { SystemNotificationItem } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterAlertCard';
import type { ManagerNotificationRawRecord } from '@/app/frontend_manager/manager_communication/communication_notification_center/schemas/ManagerCommunicationNotificationCenterApiSchema';
import type { ManagerCommunicationNotificationCenterNotificationHistoryRow } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

function normalizeChannel(raw: string | null | undefined): 'SMS' | 'Email' | 'WhatsApp' {
  const val = (raw ?? '').trim().toLowerCase();
  if (val === 'sms') return 'SMS';
  if (val === 'email') return 'Email';
  return 'WhatsApp';
}

function mapRawToHistoryRow(
  row: ManagerNotificationRawRecord,
): ManagerCommunicationNotificationCenterNotificationHistoryRow {
  const recipient = (row.recipient || row.title || 'Branch Broadcast').trim();
  const type = (row.category || 'Manual member notification').trim();
  const rawDate = row.createdAt ?? row.time ?? '';
  const date = /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : rawDate || '—';
  return {
    id: row.id,
    recipient,
    type,
    date,
    status: row.status === 'Failed' ? 'Failed' : 'Delivered',
    channel: normalizeChannel(row.icon ?? row.channel),
    message: row.message ?? row.body ?? row.desc ?? '',
  };
}

export function useManagerMyNotificationsData(libraryId?: string) {
  const queryClient = useQueryClient();
  const readKeyRef = useRef<{ id: string; key: string } | null>(null);
  const dismissKeyRef = useRef<{ id: string; key: string } | null>(null);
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
    return rows.map((row) => {
      const cat = (row.category ?? 'General').toLowerCase();
      return {
        id: row.id,
        title: row.title || 'System Notification',
        desc: row.message ?? row.body ?? row.desc ?? '',
        time: row.createdAt ?? row.time ?? '',
        icon: Bell,
        borderClass: 'border-l-4 border-l-success',
        badgeClass: 'bg-success-bg text-success border-success',
        iconBox: 'bg-success-bg text-success border-success',
        activeFill: 'border-success',
        activeGlowClass: 'mnc-alert--emerald',
        tag: row.category || 'General',
        category: (['admissions', 'maintenance', 'security'].includes(cat)
          ? cat
          : 'admissions') as SystemNotificationItem['category'],
        isRead: row.isRead,
      };
    });
  }, [query.data]);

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

  const dismissMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!dismissKeyRef.current || dismissKeyRef.current.id !== id) {
        dismissKeyRef.current = { id, key: createIdempotencyKey() };
      }
      const res = await dismissManagerNotification(id, dismissKeyRef.current.key);
      if (!res.success) throw new Error(res.message || 'Failed to dismiss notification');
      return res.data;
    },
    onSuccess: async (_data, id) => {
      dismissKeyRef.current = null;
      toast.success('Notification dismissed', { id: `manager-notif-dismiss-${id}` });
      await queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to dismiss notification', {
        id: 'manager-notif-dismiss-error',
      });
    },
  });

  const toggleRead = useCallback((id: string) => markReadMutation.mutateAsync(id), [markReadMutation]);
  const markAllRead = useCallback(() => clearAllMutation.mutateAsync(), [clearAllMutation]);
  const dismissNotification = useCallback(
    (id: string) => dismissMutation.mutateAsync(id).catch(() => undefined),
    [dismissMutation],
  );

  return {
    notificationList,
    unreadCount: notificationList.filter((n) => !n.isRead).length,
    toggleRead,
    markAllRead,
    dismissNotification,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export function useManagerSendNotificationMutation() {
  const queryClient = useQueryClient();
  const sendKeyRef = useRef<string | null>(null);
  const lastPayloadRef = useRef<string | null>(null);

  return useMutation({
    mutationFn: async (payload: SendManagerNotificationPayload) => {
      const signature = JSON.stringify(payload);
      if (lastPayloadRef.current !== signature) {
        sendKeyRef.current = null;
        lastPayloadRef.current = signature;
      }
      if (!sendKeyRef.current) {
        sendKeyRef.current = createIdempotencyKey();
      }
      const res = await sendManagerNotification(payload, sendKeyRef.current);
      if (!res.success) throw new Error(res.message || 'Failed to send notification.');
      return res.data;
    },
    onSuccess: async () => {
      sendKeyRef.current = null;
      lastPayloadRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to send notification.', {
        id: 'manager-notif-send-error',
      });
    },
  });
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
      return res.data.map(mapRawToHistoryRow);
    },
  });
  return {
    historyRows: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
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

export function useManagerNotificationQuickTemplates(libraryId?: string) {
  const query = useQuery({
    queryKey: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.quickTemplates(libraryId),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetchManagerQuickTemplates();
      if (!res.success) throw new Error(res.message || 'Failed to load quick templates.');
      return res.data;
    },
  });
  return {
    templates: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
