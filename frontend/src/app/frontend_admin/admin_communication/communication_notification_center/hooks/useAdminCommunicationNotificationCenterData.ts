// RESPONSIBILITY: Manage live notification center loading, mark-read mutations, and error rollback.
// DATA FLOW: AdminCommunicationNotificationCenterPage -> useAdminCommunicationNotificationCenterData -> API -> backend controller.
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  fetchAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from '@/app/frontend_admin/admin_communication/communication_notification_center/api/admin_communication_notification_center.api';
import { ADMIN_COMMUNICATION_NOTIFICATION_DEMO_DATA } from '@/app/frontend_admin/admin_communication/communication_notification_center/config/admin_communication_notification_center.demo_data';
import { ADMIN_COMMUNICATION_NOTIFICATION_CENTER_ROUTES } from '@/app/frontend_admin/admin_communication/communication_notification_center/config/admin_communication_notification_center.url_config';
import type { AdminCommunicationNotification } from '@/app/frontend_admin/admin_communication/communication_notification_center/types/AdminCommunicationNotificationCenterTypes';
import { markAdminCommunicationNotificationsRead } from '@/app/frontend_admin/admin_communication/communication_notification_center/utils/AdminCommunicationNotificationCenterUtils';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

export function useAdminCommunicationNotificationCenterData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [notifs, setNotifs] = useState<AdminCommunicationNotification[]>(() =>
    isDemoMode ? ADMIN_COMMUNICATION_NOTIFICATION_DEMO_DATA : [],
  );
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();

  // Effect contract: fetch live notifications when not in demo mode; cleanup prevents stale updates.
  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminNotifications(selectedBranchId)
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load notifications', { id: 'admin-notifications-load-error' });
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
      })
      .catch((err) => {
        if (active) {
          setNotifs([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load notifications', {
            id: 'admin-notifications-load-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [isDemoMode, selectedBranchId]);

  const markAllRead = () => {
    const previous = notifs;
    setNotifs((prev) => markAdminCommunicationNotificationsRead(prev));
    if (!isDemoMode) {
      void markAllAdminNotificationsRead(selectedBranchId)
        .then((res) => {
          if (!res.success) {
            setNotifs(previous);
            toast.error(res.message || 'Failed to mark all notifications as read', { id: 'admin-notifications-mark-all-error' });
          }
        })
        .catch((err) => {
          setNotifs(previous);
          toast.error(err instanceof Error ? err.message : 'Failed to mark all notifications as read', { id: 'admin-notifications-mark-all-error' });
        });
    }
  };

  const toggleNotificationRead = (id: string) => {
    const target = notifs.find((n) => n.id === id);
    const previous = notifs;
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n)));
    if (!isDemoMode && target && !target.read) {
      void markAdminNotificationRead(id)
        .then((res) => {
          if (!res.success) {
            setNotifs(previous);
            toast.error(res.message || 'Failed to mark notification as read', { id: 'admin-notifications-mark-read-error' });
          }
        })
        .catch((err) => {
          setNotifs(previous);
          toast.error(err instanceof Error ? err.message : 'Failed to mark notification as read', { id: 'admin-notifications-mark-read-error' });
        });
    }
  };

  return { notifs, selectedBranch, isAllBranches, markAllRead, toggleNotificationRead };
}
