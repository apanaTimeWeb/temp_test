// RESPONSIBILITY: Manage live notification center loading and mark-read mutations with TanStack Query v5.
// DATA FLOW: AdminCommunicationNotificationCenterPage -> useAdminCommunicationNotificationCenterData -> TanStack Query -> API -> backend controller.
import {
  dismissAdminNotification,
  fetchAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from '@/app/frontend_admin/admin_communication/communication_notification_center/api/admin_communication_notification_center.api';
import { adminCommunicationNotificationCenterQueryKeys } from '@/app/frontend_admin/admin_communication/communication_notification_center/api/admin_communication_notification_center.query_keys';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

export function useAdminCommunicationNotificationCenterData(filters?: { category?: string; search?: string }) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const queryClient = useQueryClient();
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const branchId = !isAllBranches && selectedBranchId && selectedBranchId !== 'ALL' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? null;
  const scope = useMemo(() => ({ libraryId, branchId: branchId ?? null }), [libraryId, branchId]);

  const keysRef = useRef<Record<string, string>>({});
  const getKey = useCallback((intent: string) => (keysRef.current[intent] ??= createIdempotencyKey()), []);
  const clearKey = useCallback((intent: string) => { delete keysRef.current[intent]; }, []);

  const query = useQuery({
    queryKey: adminCommunicationNotificationCenterQueryKeys.list(scope, {
      category: filters?.category,
      search: filters?.search,
    }),
    queryFn: () =>
      fetchAdminNotifications({
        branchId,
        category: filters?.category,
        search: filters?.search,
      }),
    placeholderData: keepPreviousData,
  });

  const markAllMutation = useMutation({
    mutationFn: ({ targetBranchId, idempotencyKey }: { targetBranchId?: string; idempotencyKey: string }) =>
      markAllAdminNotificationsRead(targetBranchId, idempotencyKey),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminCommunicationNotificationCenterQueryKeys.all(scope) });
    },
  });

  const markOneMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      markAdminNotificationRead(id, idempotencyKey),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminCommunicationNotificationCenterQueryKeys.all(scope) });
    },
  });

  const dismissMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      dismissAdminNotification(id, idempotencyKey),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminCommunicationNotificationCenterQueryKeys.all(scope) });
    },
  });

  const notifs = useMemo(() => query.data ?? [], [query.data]);

  const markAllRead = async () => {
    const intent = `markAll:${branchId ?? 'all'}`;
    try {
      await markAllMutation.mutateAsync({ targetBranchId: branchId, idempotencyKey: getKey(intent) });
      clearKey(intent);
      toast.success(t('NOTIFICATION_MARK_ALL_SUCCESS'), { id: 'admin-notifications-mark-all-success' });
    } catch (err) {
      toast.error(err instanceof ApiResponseError ? err.message : t('NOTIFICATION_MARK_ALL_ERROR'), {
        id: 'admin-notifications-mark-all-error',
      });
    }
  };

  const toggleNotificationRead = async (id: string) => {
    const target = notifs.find((n) => n.id === id);
    if (!target || target.read) return;
    const intent = `markRead:${id}`;
    try {
      await markOneMutation.mutateAsync({ id, idempotencyKey: getKey(intent) });
      clearKey(intent);
    } catch (err) {
      toast.error(err instanceof ApiResponseError ? err.message : t('NOTIFICATION_MARK_READ_ERROR'), {
        id: 'admin-notifications-mark-read-error',
      });
    }
  };

  const dismissNotification = async (id: string) => {
    const intent = `dismiss:${id}`;
    try {
      await dismissMutation.mutateAsync({ id, idempotencyKey: getKey(intent) });
      clearKey(intent);
      toast.success(t('NOTIFICATION_DISMISS_SUCCESS'), { id: `admin-notifications-dismiss-${id}` });
    } catch (err) {
      toast.error(err instanceof ApiResponseError ? err.message : t('NOTIFICATION_DISMISS_ERROR'), {
        id: 'admin-notifications-dismiss-error',
      });
    }
  };

  return {
    notifs,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.error instanceof ApiResponseError ? query.error.message : t('NOTIFICATION_LOAD_FAILED'),
    isMarkingAll: markAllMutation.isPending,
    isMarkingOne: markOneMutation.isPending,
    isDismissing: dismissMutation.isPending,
    refetch: () => query.refetch(),
    selectedBranch,
    isAllBranches,
    markAllRead,
    toggleNotificationRead,
    dismissNotification,
  };
}
