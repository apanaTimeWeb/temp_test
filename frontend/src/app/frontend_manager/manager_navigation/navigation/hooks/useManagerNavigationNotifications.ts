'use client';
// DATA FLOW: API (manager_navigation_navigation.api) -> TanStack Query v5 -> useManagerNavigationNotifications -> ManagerNavigationNavigationHeader

import {
  fetchManagerHeaderNotifications,
  markAllManagerHeaderNotificationsRead,
  markManagerHeaderNotificationRead,
} from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.api';
import { MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS } from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.query_keys';
import type {
  ManagerHeaderNotificationItem,
  ManagerNavigationTenantScope,
} from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';
import {
  ManagerNavigationHandledError,
  extractManagerNavigationErrorMeta,
  getManagerNavigationErrorKey,
  mapManagerNavigationNotificationRow,
} from '@/app/frontend_manager/manager_navigation/navigation/utils/manager_navigation_navigation.utils';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { toast } from '@/lib/toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, useState } from 'react';

const NOTIFICATIONS_STALE_TIME_MS = 60_000;
const EMPTY_NOTIFICATIONS: ManagerHeaderNotificationItem[] = [];

/** Manages live header notifications via TanStack Query v5 with tenant-scoped cache keys and ref-backed idempotency. */
export function useManagerNavigationNotifications(
  scope?: Partial<ManagerNavigationTenantScope>,
  options?: { enabled?: boolean },
) {
  const tErrors = useTranslations('manager.manager_navigation.errors');
  const tUi = useTranslations('manager.manager_navigation.ui');
  const queryClient = useQueryClient();
  const tenantScope: ManagerNavigationTenantScope = useMemo(
    () => ({ tenantId: scope?.tenantId ?? 'active-tenant', branchId: scope?.branchId ?? null, userId: scope?.userId ?? 'active-manager' }),
    [scope?.branchId, scope?.tenantId, scope?.userId],
  );
  const queryKey = useMemo(() => MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS.notifications(tenantScope), [tenantScope]);
  const [serverUnreadTotal, setServerUnreadTotal] = useState<number | null>(null);
  const markAllKeyRef = useRef<string | null>(null);
  const markOneKeyRef = useRef<{ id: string; key: string } | null>(null);

  const reportError = useCallback(
    (logLabel: string, fallbackId: string, err: unknown, explicitMeta?: { statusCode?: number; errorCode?: string }) => {
      const meta = explicitMeta ?? extractManagerNavigationErrorMeta(err);
      if (explicitMeta) logger.warn(logLabel, { status: meta.statusCode, code: meta.errorCode });
      else logger.error(logLabel, { status: meta.statusCode, code: meta.errorCode });
      toast.error(tErrors(getManagerNavigationErrorKey(meta.statusCode, meta.errorCode)), { id: meta.errorCode || fallbackId });
    },
    [tErrors],
  );

  const notificationsQuery = useQuery({
    queryKey,
    enabled: options?.enabled ?? true,
    staleTime: NOTIFICATIONS_STALE_TIME_MS,
    queryFn: async (): Promise<ManagerHeaderNotificationItem[]> => {
      try {
        const res = await fetchManagerHeaderNotifications();
        if (!res.success) {
          reportError('Failed to fetch manager header notifications', 'manager-header-notif-load-error', null, res);
          throw new ManagerNavigationHandledError('NOTIFICATIONS_LOAD_FAILED');
        }
        const metaTotal = (res as { meta?: { total?: unknown } }).meta?.total;
        setServerUnreadTotal(typeof metaTotal === 'number' && Number.isFinite(metaTotal) ? Math.max(0, metaTotal) : null);
        return res.data.map(mapManagerNavigationNotificationRow);
      } catch (err) {
        if (!(err instanceof ManagerNavigationHandledError)) {
          reportError('Failed to fetch manager header notifications', 'manager-header-notif-load-error', err);
        }
        throw err;
      }
    },
  });

  const markAllMutation = useMutation({
    mutationFn: async (idempotencyKey: string) => {
      const res = await markAllManagerHeaderNotificationsRead(idempotencyKey);
      if (!res.success) {
        reportError('Failed to clear manager header notifications', 'manager-header-notif-clear-error', null, res);
        throw new ManagerNavigationHandledError('NOTIFICATIONS_CLEAR_FAILED');
      }
      return res;
    },
    onSuccess: () => {
      markAllKeyRef.current = null;
      setServerUnreadTotal(0);
      queryClient.setQueryData<ManagerHeaderNotificationItem[]>(queryKey, (prev) =>
        (prev ?? EMPTY_NOTIFICATIONS).map((item) => ({ ...item, read: true })),
      );
      void queryClient.invalidateQueries({ queryKey });
      toast.success(tUi('notifications_marked_all_read'), { id: 'manager-header-mark-all-read' });
    },
    onError: (err) => {
      if (!(err instanceof ManagerNavigationHandledError)) {
        reportError('Failed to mark all manager header notifications read', 'manager-header-notif-clear-error', err);
      }
    },
  });

  const markOneMutation = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const res = await markManagerHeaderNotificationRead(id, idempotencyKey);
      if (!res.success) {
        reportError('Failed to mark manager header notification read', `manager-header-notif-read-${id}`, null, res);
        throw new ManagerNavigationHandledError('NOTIFICATION_READ_FAILED');
      }
      return { id };
    },
    onSuccess: ({ id }) => {
      markOneKeyRef.current = null;
      setServerUnreadTotal((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
      queryClient.setQueryData<ManagerHeaderNotificationItem[]>(queryKey, (prev) =>
        (prev ?? EMPTY_NOTIFICATIONS).map((item) => (item.id === id ? { ...item, read: true } : item)),
      );
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (err) => {
      if (!(err instanceof ManagerNavigationHandledError)) {
        reportError('Failed to mark manager header notification read', 'manager-header-notif-read-error', err);
      }
    },
  });

  const markAllAsRead = useCallback(async () => {
    if (!markAllKeyRef.current) markAllKeyRef.current = createIdempotencyKey();
    try { await markAllMutation.mutateAsync(markAllKeyRef.current); } catch { /* Handled via onError */ }
  }, [markAllMutation]);

  const markAsRead = useCallback(async (id: string) => {
    if (!markOneKeyRef.current || markOneKeyRef.current.id !== id) {
      markOneKeyRef.current = { id, key: createIdempotencyKey() };
    }
    try { await markOneMutation.mutateAsync({ id, idempotencyKey: markOneKeyRef.current.key }); } catch { /* Handled via onError */ }
  }, [markOneMutation]);

  const notifications = notificationsQuery.data ?? EMPTY_NOTIFICATIONS;
  const unreadCount = serverUnreadTotal !== null ? serverUnreadTotal : notifications.filter((n) => !n.read).length;
  return {
    notifications, unreadCount,
    isPending: notificationsQuery.isPending, isError: notificationsQuery.isError,
    isMarkingAllRead: markAllMutation.isPending, markAllAsRead, markAsRead, refetch: notificationsQuery.refetch,
  };
}
