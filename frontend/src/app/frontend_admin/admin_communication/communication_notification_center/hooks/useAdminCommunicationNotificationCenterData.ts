// RESPONSIBILITY: Manage live notification center loading and mark-read mutations with TanStack Query v5.
// DATA FLOW: AdminCommunicationNotificationCenterPage -> useAdminCommunicationNotificationCenterData -> TanStack Query -> API -> backend controller.
import {
  dismissAdminNotification,
  fetchAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from '@/app/frontend_admin/admin_communication/communication_notification_center/api/admin_communication_notification_center.api';
import {
  adminCommunicationNotificationCenterQueryKeys,
  buildNotificationCenterScopeKey,
} from '@/app/frontend_admin/admin_communication/communication_notification_center/api/admin_communication_notification_center.query_keys';
import { resolveAdminCommunicationNotificationCenterErrorMessage } from '@/app/frontend_admin/admin_communication/communication_notification_center/utils/resolveAdminCommunicationNotificationCenterErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

export function useAdminCommunicationNotificationCenterData(filters?: { category?: string; search?: string }) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const queryClient = useQueryClient();
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const currentUser = getCurrentUser('admin');
  const branchId = !isAllBranches && selectedBranchId && selectedBranchId !== 'ALL' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? currentUser?.libraryId ?? null;
  const userId = currentUser?.userId ?? null;
  const role = currentUser?.role ?? 'admin';
  const scope = useMemo(() => ({ role, libraryId, branchId: branchId ?? null, userId }), [role, libraryId, branchId, userId]);
  const scopeKey = buildNotificationCenterScopeKey(scope);
  const prevScopeRef = useRef(scopeKey);
  const scopeChanged = prevScopeRef.current !== scopeKey;
  useEffect(() => {
    prevScopeRef.current = scopeKey;
  }, [scopeKey]);

  const keysRef = useRef<Record<string, string>>({});
  const getKey = useCallback((intent: string) => (keysRef.current[intent] ??= createIdempotencyKey()), []);
  const clearKey = useCallback((intent: string) => { delete keysRef.current[intent]; }, []);
  const invalidateAll = () => queryClient.invalidateQueries({ queryKey: adminCommunicationNotificationCenterQueryKeys.all(scope) });

  const query = useQuery({
    queryKey: adminCommunicationNotificationCenterQueryKeys.list(scope, { category: filters?.category, search: filters?.search }),
    queryFn: () => fetchAdminNotifications({ branchId, category: filters?.category, search: filters?.search }),
    placeholderData: (previousData) => (scopeChanged ? undefined : previousData),
  });

  const markAllMutation = useMutation({
    mutationFn: ({ targetBranchId, idempotencyKey }: { targetBranchId?: string; idempotencyKey: string }) =>
      markAllAdminNotificationsRead(targetBranchId, idempotencyKey),
    onSuccess: invalidateAll,
  });

  const markOneMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      markAdminNotificationRead(id, idempotencyKey),
    onSuccess: invalidateAll,
  });

  const dismissMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      dismissAdminNotification(id, idempotencyKey),
    onSuccess: invalidateAll,
  });

  const notifs = useMemo(() => query.data ?? [], [query.data]);
  const errDict = (generic: string) => ({ network: t('NOTIFICATION_ERROR_NETWORK'), timeout: t('NOTIFICATION_ERROR_TIMEOUT'), generic });

  const markAllRead = async () => {
    if (markAllMutation.isPending) return;
    const intent = `markAll:${branchId ?? 'all'}`;
    try {
      await markAllMutation.mutateAsync({ targetBranchId: branchId, idempotencyKey: getKey(intent) });
      clearKey(intent);
      toast.success(t('NOTIFICATION_MARK_ALL_SUCCESS'), { id: 'admin-notifications-mark-all-success' });
    } catch (err) {
      toast.error(resolveAdminCommunicationNotificationCenterErrorMessage(err, errDict(t('NOTIFICATION_MARK_ALL_ERROR'))), { id: 'admin-notifications-mark-all-error' });
    }
  };

  const toggleNotificationRead = async (id: string) => {
    const target = notifs.find((n) => n.id === id);
    if (!target || target.read || markOneMutation.isPending) return;
    const intent = `markRead:${id}`;
    try {
      await markOneMutation.mutateAsync({ id, idempotencyKey: getKey(intent) });
      clearKey(intent);
    } catch (err) {
      toast.error(resolveAdminCommunicationNotificationCenterErrorMessage(err, errDict(t('NOTIFICATION_MARK_READ_ERROR'))), { id: 'admin-notifications-mark-read-error' });
    }
  };

  const dismissNotification = async (id: string) => {
    if (dismissMutation.isPending) return;
    const intent = `dismiss:${id}`;
    try {
      await dismissMutation.mutateAsync({ id, idempotencyKey: getKey(intent) });
      clearKey(intent);
      toast.success(t('NOTIFICATION_DISMISS_SUCCESS'), { id: `admin-notifications-dismiss-${id}` });
    } catch (err) {
      toast.error(resolveAdminCommunicationNotificationCenterErrorMessage(err, errDict(t('NOTIFICATION_DISMISS_ERROR'))), { id: 'admin-notifications-dismiss-error' });
    }
  };

  return {
    notifs, isLoading: query.isLoading, isFetching: query.isFetching, isError: query.isError,
    errorMessage: query.isError ? resolveAdminCommunicationNotificationCenterErrorMessage(query.error, errDict(t('NOTIFICATION_LOAD_FAILED'))) : '',
    isMarkingAll: markAllMutation.isPending, isMarkingOne: markOneMutation.isPending, isDismissing: dismissMutation.isPending,
    refetch: () => query.refetch(), selectedBranch, isAllBranches,
    markAllRead, toggleNotificationRead, dismissNotification,
  };
}
