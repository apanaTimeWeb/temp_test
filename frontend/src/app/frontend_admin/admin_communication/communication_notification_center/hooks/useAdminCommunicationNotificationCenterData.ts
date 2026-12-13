// RESPONSIBILITY: Manage live notification center loading, mark-read mutations, and error rollback.
// DATA FLOW: AdminCommunicationNotificationCenterPage -> useAdminCommunicationNotificationCenterData -> API -> backend controller.
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  fetchAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from '@/app/frontend_admin/admin_communication/communication_notification_center/api/admin_communication_notification_center.api';
import { ADMIN_COMMUNICATION_NOTIFICATION_CENTER_ROUTES } from '@/app/frontend_admin/admin_communication/communication_notification_center/config/admin_communication_notification_center.url_config';
import type { AdminCommunicationNotification } from '@/app/frontend_admin/admin_communication/communication_notification_center/types/AdminCommunicationNotificationCenterTypes';
import { markAdminCommunicationNotificationsRead } from '@/app/frontend_admin/admin_communication/communication_notification_center/utils/AdminCommunicationNotificationCenterUtils';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';

export function useAdminCommunicationNotificationCenterData() {
  const [notifs, setNotifs] = useState<AdminCommunicationNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const keysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intent: string) => (keysRef.current[intent] ??= createIdempotencyKey()), []);
  const clearKey = useCallback((intent: string) => { delete keysRef.current[intent]; }, []);

  const loadNotifications = useCallback(async (isMounted?: () => boolean) => {
    setIsLoading(true);
    setIsError(false);
    setErrorMessage(null);
    try {
      const res = await fetchAdminNotifications(selectedBranchId);
      if (isMounted && !isMounted()) return;
      if (!res.success) {
        const msg = res.message || 'Failed to load notifications';
        setIsError(true);
        setErrorMessage(msg);
        toast.error(msg, { id: 'admin-notifications-load-error' });
        return;
      }
      const rows = Array.isArray(res.data)
        ? res.data
        : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
          ? ((res.data as { items: unknown[] }).items)
          : [];
      const mapped: AdminCommunicationNotification[] = rows.map((raw) => {
        const r = raw as Record<string, unknown>;
        const catRaw = String(r.category ?? 'Operations');
        const category =
          catRaw === 'Finance' || catRaw === 'CRM' || catRaw === 'Operations' || catRaw === 'Attendance'
            ? catRaw
            : 'Operations';
        const prio = String(r.priority ?? 'MEDIUM').toUpperCase();
        return {
          id: String(r.id ?? ''),
          category,
          icon: String(r.icon ?? 'bell'),
          titleKey: 'SAMPLE_SUBSCRIPTIONS_EXPIRE_TITLE',
          descriptionKey: 'SAMPLE_SUBSCRIPTIONS_EXPIRE_DESCRIPTION',
          timeKey: 'TIME_TWO_HOURS_AGO',
          titleText: String(r.title ?? 'Notification'),
          descriptionText: String(r.message ?? ''),
          timeText: String(r.createdAt ?? '').slice(0, 10) || '—',
          priority: prio === 'HIGH' || prio === 'URGENT' ? 'High' : 'Medium',
          link: String(r.actionLink ?? ADMIN_COMMUNICATION_NOTIFICATION_CENTER_ROUTES.DASHBOARD_OVERVIEW),
          read: Boolean(r.isRead),
          branch: r.branchName ? String(r.branchName) : undefined,
        };
      });
      setNotifs(mapped);
    } catch (err) {
      if (isMounted && !isMounted()) return;
      const msg = err instanceof Error ? err.message : 'Failed to load notifications';
      setNotifs([]);
      setIsError(true);
      setErrorMessage(msg);
      toast.error(msg, { id: 'admin-notifications-load-error' });
    } finally {
      if (!isMounted || isMounted()) setIsLoading(false);
    }
  }, [selectedBranchId]);

  useEffect(() => {
    let active = true;
    void loadNotifications(() => active);
    return () => { active = false; };
  }, [loadNotifications]);

  const markAllRead = () => {
    const intent = `markAll:${selectedBranchId ?? 'all'}`;
    const previous = notifs;
    setNotifs((prev) => markAdminCommunicationNotificationsRead(prev));
    void markAllAdminNotificationsRead(selectedBranchId, getKey(intent))
      .then((res) => {
        if (!res.success) {
          setNotifs(previous);
          toast.error(res.message || 'Failed to mark all notifications as read', { id: 'admin-notifications-mark-all-error' });
          return;
        }
        clearKey(intent);
      })
      .catch((err) => {
        setNotifs(previous);
        toast.error(err instanceof Error ? err.message : 'Failed to mark all notifications as read', { id: 'admin-notifications-mark-all-error' });
      });
  };

  const toggleNotificationRead = (id: string) => {
    const target = notifs.find((n) => n.id === id);
    const previous = notifs;
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n)));
    if (target && !target.read) {
      const intent = `markRead:${id}`;
      void markAdminNotificationRead(id, getKey(intent))
        .then((res) => {
          if (!res.success) {
            setNotifs(previous);
            toast.error(res.message || 'Failed to mark notification as read', { id: 'admin-notifications-mark-read-error' });
            return;
          }
          clearKey(intent);
        })
        .catch((err) => {
          setNotifs(previous);
          toast.error(err instanceof Error ? err.message : 'Failed to mark notification as read', { id: 'admin-notifications-mark-read-error' });
        });
    }
  };

  return { notifs, isLoading, isError, errorMessage, refetch: () => loadNotifications(), selectedBranch, isAllBranches, markAllRead, toggleNotificationRead };
}
