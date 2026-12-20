// RESPONSIBILITY: Session-scoped TanStack Query v5 query hooks for Notification Center.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  fetchSuperadminNotifications,
  type NotificationFilterParams,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.api';
import {
  fetchSuperadminNotificationTemplates,
  fetchSuperadminNotificationUsage,
  fetchSuperadminTargetAccounts,
  fetchSuperadminTenantWallets,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center_templates.api';
import { SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.query_keys';
import { readNotificationCenterScope } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/utils/SuperadminCommunicationNotificationCenterEnvelope';

export {
  useDispatchNotificationMutation,
  useRetryNotificationMutation,
  useUpdateTemplateMutation,
  useTopUpTenantWalletMutation,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/hooks/useSuperadminCommunicationNotificationCenterMutations';

export function useSuperadminNotificationsQuery(params: NotificationFilterParams = {}) {
  const scope = useMemo(() => readNotificationCenterScope(), []);
  return useQuery({
    queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.scopedList(scope, params as Record<string, string | number | boolean | null | undefined>),
    queryFn: async () => { const res = await fetchSuperadminNotifications(params); if (!res.success) throw new Error('Failed to load notification data'); return res.data; },
    staleTime: 30000, gcTime: 300000,
  });
}

export function useSuperadminTemplatesQuery() {
  const scope = useMemo(() => readNotificationCenterScope(), []);
  return useQuery({
    queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.scopedTemplates(scope),
    queryFn: async () => { const res = await fetchSuperadminNotificationTemplates(); if (!res.success) throw new Error('Failed to load notification data'); return res.data; },
    staleTime: 60000, gcTime: 300000,
  });
}

export function useSuperadminUsageAnalyticsQuery() {
  const scope = useMemo(() => readNotificationCenterScope(), []);
  return useQuery({
    queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.scopedUsage(scope),
    queryFn: async () => { const res = await fetchSuperadminNotificationUsage(); if (!res.success) throw new Error('Failed to load notification data'); return res.data; },
    staleTime: 30000, gcTime: 300000,
  });
}

export function useSuperadminTargetAccountsQuery() {
  const scope = useMemo(() => readNotificationCenterScope(), []);
  return useQuery({
    queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.scopedAccounts(scope),
    queryFn: async () => { const res = await fetchSuperadminTargetAccounts(); if (!res.success) throw new Error('Failed to load notification data'); return res.data; },
    staleTime: 60000, gcTime: 300000,
  });
}

export function useSuperadminTenantWalletsQuery() {
  const scope = useMemo(() => readNotificationCenterScope(), []);
  return useQuery({
    queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.scopedWallets(scope),
    queryFn: async () => { const res = await fetchSuperadminTenantWallets(); if (!res.success) throw new Error('Failed to load notification data'); return res.data; },
    staleTime: 30000, gcTime: 300000,
  });
}
