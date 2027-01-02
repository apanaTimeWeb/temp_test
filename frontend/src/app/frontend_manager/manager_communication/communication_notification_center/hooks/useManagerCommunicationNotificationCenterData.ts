'use client';
// RESPONSIBILITY: Scoped TanStack Query v5 hook for manager notifications list and read/unread/clear/dismiss mutations.

import {
  clearAllManagerNotifications,
  dismissManagerNotification,
  fetchManagerNotifications,
  markManagerNotificationRead,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/api/manager_communication_notification_center.api';
import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_notification_center/api/manager_communication_notification_center.query_keys';
import { useManagerNotificationCenterScope } from '@/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterQueries';
import type { SystemNotificationItem } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import {
  NotificationCenterRequestError,
  resolveNotificationCenterErrorKey,
  resolveNotificationCenterErrorMessage,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/utils/ManagerCommunicationNotificationCenterHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

function resolveCategoryStyle(catLower: string): { category: SystemNotificationItem['category']; tone: string; border: string } {
  if (catLower.includes('maint')) return { category: 'maintenance', tone: 'bg-warning-bg text-warning-text border-warning', border: 'border-l-4 border-l-warning' };
  if (catLower.includes('secur') || catLower.includes('urgent')) return { category: 'security', tone: 'bg-danger-bg text-danger-text border-danger', border: 'border-l-4 border-l-danger' };
  if (catLower.includes('admiss')) return { category: 'admissions', tone: 'bg-success-bg text-success-text border-success', border: 'border-l-4 border-l-success' };
  return { category: 'general', tone: 'bg-info-bg text-info-text border-info', border: 'border-l-4 border-l-info' };
}

export function useManagerMyNotificationsData() {
  const queryClient = useQueryClient();
  const locale = useLocale();
  const tUi = useTranslations('manager.manager_notification_center.ui');
  const tErrors = useTranslations('manager.manager_notification_center.errors');
  const scope = useManagerNotificationCenterScope();
  const readKeyRef = useRef<{ id: string; isRead: boolean; key: string } | null>(null);
  const dismissKeyRef = useRef<{ id: string; key: string } | null>(null);
  const clearAllKeyRef = useRef<string | null>(null);
  const safeLocale = locale.toLowerCase().startsWith('hi') ? 'hi-IN' : 'en-US';

  const query = useQuery({
    queryKey: [...MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.list(scope), 'inbox'],
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerNotifications(scope.branchId, 'inbox');
      if (!res.success) throw new NotificationCenterRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED', res.message);
      const totalFromMeta = typeof res.totalCount === 'number' ? res.totalCount : res.data.length;
      const isTruncated = Boolean(res.isTruncated || totalFromMeta > res.data.length);
      return { items: res.data, isTruncated, totalCount: totalFromMeta };
    },
  });

  const notificationList = useMemo<SystemNotificationItem[]>(() => {
    const fmt = new Intl.DateTimeFormat(safeLocale, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    return (query.data?.items ?? []).map((row) => {
      const style = resolveCategoryStyle((row.category ?? 'General').toLowerCase());
      const rawTime = String(row.createdAt ?? row.time ?? '').trim();
      const parsedTime = rawTime ? new Date(rawTime.replace(/^(\d{4}-\d{2}-\d{2})\s+/, '$1T')) : null;
      const displayTime = parsedTime && !Number.isNaN(parsedTime.getTime()) ? fmt.format(parsedTime) : rawTime;
      return {
        id: row.id,
        title: row.title || tUi('system_notification_fallback_title'),
        desc: row.message ?? row.body ?? row.desc ?? '',
        time: displayTime,
        icon: Bell,
        borderClass: style.border,
        badgeClass: style.tone,
        iconBox: style.tone,
        activeFill: 'border-border-focus',
        activeGlowClass: 'bg-surface border-border-focus',
        tag: row.category || tUi('general_tag'),
        category: style.category,
        isRead: row.isRead,
      };
    });
  }, [query.data?.items, safeLocale, tUi]);

  const invalidateAll = useCallback(
    () => queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.all(scope) }),
    [queryClient, scope],
  );

  const markReadMutation = useMutation({
    mutationFn: async ({ id, isRead }: { id: string; isRead: boolean }) => {
      if (!readKeyRef.current || readKeyRef.current.id !== id || readKeyRef.current.isRead !== isRead) {
        readKeyRef.current = { id, isRead, key: createIdempotencyKey() };
      }
      const res = await markManagerNotificationRead(id, readKeyRef.current.key, isRead);
      if (!res.success) throw new NotificationCenterRequestError(res.statusCode, res.errorCode || 'UPDATE_FAILED', res.message);
      return res.data;
    },
    onSuccess: async (_data, vars) => { readKeyRef.current = null; toast.info(tUi('toast_status_updated'), { id: `manager-notif-read-${vars.id}` }); await invalidateAll(); },
    onError: (err) => { toast.error(resolveNotificationCenterErrorMessage(err, tErrors, 'UPDATE_FAILED'), { id: 'manager-notif-read-error' }); },
  });

  const clearAllMutation = useMutation({
    mutationFn: async () => {
      if (!clearAllKeyRef.current) clearAllKeyRef.current = createIdempotencyKey();
      const res = await clearAllManagerNotifications(clearAllKeyRef.current, scope.branchId);
      if (!res.success) throw new NotificationCenterRequestError(res.statusCode, res.errorCode || 'CLEAR_FAILED', res.message);
      return res.data;
    },
    onSuccess: async () => { clearAllKeyRef.current = null; toast.success(tUi('toast_all_marked_read'), { id: 'manager-notif-mark-all-read' }); await invalidateAll(); },
    onError: (err) => { toast.error(resolveNotificationCenterErrorMessage(err, tErrors, 'CLEAR_FAILED'), { id: 'manager-notif-clear-error' }); },
  });

  const dismissMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!dismissKeyRef.current || dismissKeyRef.current.id !== id) dismissKeyRef.current = { id, key: createIdempotencyKey() };
      const res = await dismissManagerNotification(id, dismissKeyRef.current.key);
      if (!res.success) throw new NotificationCenterRequestError(res.statusCode, res.errorCode || 'DISMISS_FAILED', res.message);
      return res.data;
    },
    onSuccess: async (_data, id) => { dismissKeyRef.current = null; toast.success(tUi('toast_dismissed'), { id: `manager-notif-dismiss-${id}` }); await invalidateAll(); },
    onError: (err) => { toast.error(resolveNotificationCenterErrorMessage(err, tErrors, 'DISMISS_FAILED'), { id: 'manager-notif-dismiss-error' }); },
  });

  return {
    notificationList,
    unreadCount: notificationList.filter((n) => !n.isRead).length,
    isTruncated: Boolean(query.data?.isTruncated),
    totalCount: query.data?.totalCount ?? notificationList.length,
    toggleRead: useCallback((id: string, isRead: boolean) => markReadMutation.mutateAsync({ id, isRead }), [markReadMutation]),
    markAllRead: useCallback(() => clearAllMutation.mutateAsync(), [clearAllMutation]),
    dismissNotification: useCallback((id: string) => dismissMutation.mutateAsync(id), [dismissMutation]),
    isLoading: query.isLoading,
    isError: query.isError,
    isMutating: markReadMutation.isPending || clearAllMutation.isPending || dismissMutation.isPending,
    errorKey: query.isError ? resolveNotificationCenterErrorKey(query.error, 'LOAD_FAILED') : null,
    errorMessage: query.isError ? resolveNotificationCenterErrorMessage(query.error, tErrors, 'LOAD_FAILED') : null,
    refetch: query.refetch,
  };
}
