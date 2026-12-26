'use client';
// DATA FLOW: API (manager_navigation_navigation.api) -> TanStack Query v5 -> useManagerNavigationNotifications -> ManagerNavigationNavigationHeader

import {
  fetchManagerHeaderNotifications,
  markAllManagerHeaderNotificationsRead,
  markManagerHeaderNotificationRead,
} from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.api';
import { MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS } from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.query_keys';
import type { ManagerNavigationNotificationRawItem } from '@/app/frontend_manager/manager_navigation/navigation/schemas/manager_navigation_navigation.schemas';
import type {
  ManagerHeaderNotificationItem,
  ManagerNavigationTenantScope,
} from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

const NOTIFICATION_PRIORITY_VALUES = ['high', 'medium', 'info'] as const;
const NOTIFICATIONS_STALE_TIME_MS = 60_000;
const EMPTY_NOTIFICATIONS: ManagerHeaderNotificationItem[] = [];

class HandledNavError extends Error {}

function mapNotificationRow(row: ManagerNavigationNotificationRawItem): ManagerHeaderNotificationItem {
  const rawPriority = String(row.priority ?? '').toLowerCase();
  const priority = NOTIFICATION_PRIORITY_VALUES.includes(rawPriority as (typeof NOTIFICATION_PRIORITY_VALUES)[number])
    ? (rawPriority as ManagerHeaderNotificationItem['priority'])
    : 'info';
  return {
    id: row.id, title: row.title ?? '', description: row.message ?? row.body ?? row.description ?? '',
    time: row.createdAt ?? row.time ?? '', category: row.category ?? '', priority,
    read: Boolean(row.isRead ?? row.read), branch: row.branchName ?? row.branch ?? '',
  };
}

function getNavErrorKey(status?: number, errorCode?: string) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'network' as const;
  const code = (errorCode ?? '').toUpperCase();
  if (status === StatusCodes.UNAUTHORIZED || code.includes('UNAUTHORIZED')) return 'UNAUTHORIZED' as const;
  if (status === StatusCodes.FORBIDDEN || code.includes('FORBIDDEN')) return 'FORBIDDEN' as const;
  if (status === StatusCodes.NOT_FOUND || code.includes('NOT_FOUND')) return 'NOT_FOUND' as const;
  if (status === StatusCodes.CONFLICT || code.includes('CONFLICT')) return 'CONFLICT' as const;
  if (status === StatusCodes.TOO_MANY_REQUESTS || code.includes('RATE_LIMIT')) return 'RATE_LIMITED' as const;
  return status !== undefined && status >= StatusCodes.INTERNAL_SERVER_ERROR ? ('SERVER_ERROR' as const) : ('unexpected' as const);
}

/** Manages live header notifications via TanStack Query v5 with tenant-scoped cache keys and ref-backed idempotency. */
export function useManagerNavigationNotifications(scope?: Partial<ManagerNavigationTenantScope>) {
  const tErrors = useTranslations('manager.manager_navigation.errors');
  const tUi = useTranslations('manager.manager_navigation.ui');
  const queryClient = useQueryClient();
  const tenantScope: ManagerNavigationTenantScope = useMemo(
    () => ({ tenantId: scope?.tenantId ?? 'active-tenant', branchId: scope?.branchId ?? null, userId: scope?.userId ?? 'active-manager' }),
    [scope?.branchId, scope?.tenantId, scope?.userId],
  );
  const queryKey = useMemo(() => MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS.notifications(tenantScope), [tenantScope]);
  const markAllKeyRef = useRef<string | null>(null);
  const markOneKeyRef = useRef<{ id: string; key: string } | null>(null);

  const notificationsQuery = useQuery({
    queryKey, staleTime: NOTIFICATIONS_STALE_TIME_MS,
    queryFn: async (): Promise<ManagerHeaderNotificationItem[]> => {
      try {
        const res = await fetchManagerHeaderNotifications();
        if (!res.success) {
          logger.warn('Failed to fetch manager header notifications', { status: res.statusCode, code: res.errorCode });
          toast.error(tErrors(getNavErrorKey(res.statusCode, res.errorCode)), { id: res.errorCode || 'manager-header-notif-load-error' });
          throw new HandledNavError('NOTIFICATIONS_LOAD_FAILED');
        }
        return res.data.map(mapNotificationRow);
      } catch (err) {
        if (!(err instanceof HandledNavError)) {
          logger.error('Failed to fetch manager header notifications', err);
          toast.error(tErrors(getNavErrorKey()), { id: 'manager-header-notif-load-error' });
        }
        throw err;
      }
    },
  });

  const markAllMutation = useMutation({
    mutationFn: async (idempotencyKey: string) => {
      const res = await markAllManagerHeaderNotificationsRead(idempotencyKey);
      if (!res.success) {
        logger.warn('Failed to clear manager header notifications', { status: res.statusCode, code: res.errorCode });
        toast.error(tErrors(getNavErrorKey(res.statusCode, res.errorCode)), { id: res.errorCode || 'manager-header-notif-clear-error' });
        throw new HandledNavError('NOTIFICATIONS_CLEAR_FAILED');
      }
      return res;
    },
    onSuccess: () => {
      markAllKeyRef.current = null;
      queryClient.setQueryData<ManagerHeaderNotificationItem[]>(queryKey, (prev) => (prev ?? EMPTY_NOTIFICATIONS).map((item) => ({ ...item, read: true })));
      void queryClient.invalidateQueries({ queryKey: MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS.all(tenantScope) });
      toast.success(tUi('notifications_marked_all_read'), { id: 'manager-header-mark-all-read' });
    },
    onError: (err) => {
      if (!(err instanceof HandledNavError)) {
        logger.error('Failed to mark all manager header notifications read', err);
        toast.error(tErrors(getNavErrorKey()), { id: 'manager-header-notif-clear-error' });
      }
    },
  });

  const markOneMutation = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const res = await markManagerHeaderNotificationRead(id, idempotencyKey);
      if (!res.success) {
        logger.warn('Failed to mark manager header notification read', { status: res.statusCode, code: res.errorCode });
        toast.error(tErrors(getNavErrorKey(res.statusCode, res.errorCode)), { id: res.errorCode || `manager-header-notif-read-${id}` });
        throw new HandledNavError('NOTIFICATION_READ_FAILED');
      }
      return { id };
    },
    onSuccess: ({ id }) => {
      markOneKeyRef.current = null;
      queryClient.setQueryData<ManagerHeaderNotificationItem[]>(queryKey, (prev) =>
        (prev ?? EMPTY_NOTIFICATIONS).map((item) => (item.id === id ? { ...item, read: true } : item)),
      );
      void queryClient.invalidateQueries({ queryKey: MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      if (!(err instanceof HandledNavError)) {
        logger.error('Failed to mark manager header notification read', err);
        toast.error(tErrors(getNavErrorKey()), { id: 'manager-header-notif-read-error' });
      }
    },
  });

  const markAllAsRead = useCallback(async () => {
    if (!markAllKeyRef.current) markAllKeyRef.current = createIdempotencyKey();
    try { await markAllMutation.mutateAsync(markAllKeyRef.current); } catch { /* Handled via onError */ }
  }, [markAllMutation]);
  const markAsRead = useCallback(async (id: string) => {
    if (!markOneKeyRef.current || markOneKeyRef.current.id !== id) markOneKeyRef.current = { id, key: createIdempotencyKey() };
    try { await markOneMutation.mutateAsync({ id, idempotencyKey: markOneKeyRef.current.key }); } catch { /* Handled via onError */ }
  }, [markOneMutation]);

  const notifications = notificationsQuery.data ?? EMPTY_NOTIFICATIONS;
  return {
    notifications, unreadCount: notifications.filter((n) => !n.read).length, isPending: notificationsQuery.isPending, isError: notificationsQuery.isError,
    isMarkingAllRead: markAllMutation.isPending, markAllAsRead, markAsRead, refetch: notificationsQuery.refetch,
  };
}
