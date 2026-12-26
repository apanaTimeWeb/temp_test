// RESPONSIBILITY: Manage live notification center loading and mark-read mutations with TanStack Query v5.
// DATA FLOW: AdminCommunicationNotificationCenterPage -> useAdminCommunicationNotificationCenterData -> TanStack Query -> API -> backend controller.
import {
  createAdminNotification,
  dismissAdminNotification,
  fetchAdminNotificationsWithMeta,
  markAdminNotificationRead,
  markAdminNotificationUnread,
  markAllAdminNotificationsRead,
} from '@/app/frontend_admin/admin_communication/communication_notification_center/api/admin_communication_notification_center.api';
import {
  adminCommunicationNotificationCenterQueryKeys,
  buildNotificationCenterScopeKey,
} from '@/app/frontend_admin/admin_communication/communication_notification_center/api/admin_communication_notification_center.query_keys';
import { resolveAdminCommunicationNotificationCenterErrorMessage } from '@/app/frontend_admin/admin_communication/communication_notification_center/utils/resolveAdminCommunicationNotificationCenterErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export function useAdminCommunicationNotificationCenterData(filters?: { category?: string; search?: string; unreadOnly?: boolean }) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const locale = useLocale();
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
  useEffect(() => { prevScopeRef.current = scopeKey; }, [scopeKey]);

  const keysRef = useRef<Record<string, string>>({});
  const [pendingMarkReadIds, setPendingMarkReadIds] = useState<ReadonlySet<string>>(() => new Set());
  const getKey = useCallback((intent: string) => (keysRef.current[intent] ??= createIdempotencyKey()), []);
  const clearKey = useCallback((intent: string) => { delete keysRef.current[intent]; }, []);
  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: adminCommunicationNotificationCenterQueryKeys.all(scope) });
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('admin:notifications-updated'));
    return queryClient.invalidateQueries({ queryKey: ['admin-navigation-shell'] });
  };

  const query = useQuery({
    queryKey: adminCommunicationNotificationCenterQueryKeys.list(scope, {
      category: filters?.category,
      search: filters?.search,
      unreadOnly: filters?.unreadOnly ? '1' : '0',
    }),
    queryFn: () => fetchAdminNotificationsWithMeta({ branchId, category: filters?.category, search: filters?.search, unreadOnly: filters?.unreadOnly, locale }),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    placeholderData: (previousData) => (scopeChanged ? undefined : previousData),
  });

  const markAllMutation = useMutation({
    mutationFn: ({ targetBranchId, idempotencyKey }: { targetBranchId?: string; idempotencyKey: string }) =>
      markAllAdminNotificationsRead(targetBranchId, idempotencyKey),
    onSuccess: invalidateAll,
  });

  const markOneMutation = useMutation({
    mutationFn: ({ id, nextRead, idempotencyKey }: { id: string; nextRead: boolean; idempotencyKey: string }) =>
      nextRead ? markAdminNotificationRead(id, idempotencyKey) : markAdminNotificationUnread(id, idempotencyKey),
    onSuccess: invalidateAll,
  });

  const dismissMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      dismissAdminNotification(id, idempotencyKey),
    onSuccess: invalidateAll,
  });

  const createMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: { branchId?: string; title: string; message: string; category?: string; priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'; actionLink?: string }; idempotencyKey: string }) =>
      createAdminNotification(payload, idempotencyKey),
    onSuccess: invalidateAll,
  });

  const notifs = useMemo(() => query.data?.items ?? [], [query.data]);
  const unreadCount = query.data?.unreadCount ?? null;
  const totalAlerts = query.data?.totalAlerts ?? null;
  const highPriorityCount = query.data?.highPriorityCount ?? null;
  const totalCount = query.data?.total ?? null;
  const byCategory = query.data?.byCategory ?? null;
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
    if (!target || pendingMarkReadIds.has(id)) return;
    const nextRead = !target.read;
    const intent = `${nextRead ? 'markRead' : 'markUnread'}:${id}`;
    setPendingMarkReadIds((prev) => new Set(prev).add(id));
    try { await markOneMutation.mutateAsync({ id, nextRead, idempotencyKey: getKey(intent) }); clearKey(intent); }
    catch (err) { toast.error(resolveAdminCommunicationNotificationCenterErrorMessage(err, errDict(t('NOTIFICATION_MARK_READ_ERROR'))), { id: 'admin-notifications-mark-read-error' }); }
    finally { setPendingMarkReadIds((prev) => { const next = new Set(prev); next.delete(id); return next; }); }
  };

  const dismissNotification = async (id: string): Promise<boolean> => {
    if (dismissMutation.isPending) return false;
    const intent = `dismiss:${id}`;
    try {
      await dismissMutation.mutateAsync({ id, idempotencyKey: getKey(intent) });
      clearKey(intent);
      toast.success(t('NOTIFICATION_DISMISS_SUCCESS'), { id: `admin-notifications-dismiss-${id}` });
      return true;
    } catch (err) {
      toast.error(resolveAdminCommunicationNotificationCenterErrorMessage(err, errDict(t('NOTIFICATION_DISMISS_ERROR'))), { id: 'admin-notifications-dismiss-error' });
      return false;
    }
  };

  const createNotification = async (payload: { branchId?: string; title: string; message: string; category?: string; priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'; actionLink?: string }): Promise<boolean> => {
    if (createMutation.isPending) return false;
    const intent = `create:${JSON.stringify(payload)}`;
    try {
      await createMutation.mutateAsync({ payload, idempotencyKey: getKey(intent) });
      clearKey(intent);
      toast.success(t('NOTIFICATION_CREATE_SUCCESS'), { id: 'admin-notifications-created' });
      return true;
    } catch (err) {
      toast.error(resolveAdminCommunicationNotificationCenterErrorMessage(err, errDict(t('NOTIFICATION_CREATE_ERROR'))), { id: 'admin-notifications-create-error' });
      return false;
    }
  };

  return {
    notifs, unreadCount, totalAlerts, highPriorityCount, totalCount, byCategory, isLoading: query.isLoading, isFetching: query.isFetching, isError: query.isError,
    errorMessage: query.isError ? resolveAdminCommunicationNotificationCenterErrorMessage(query.error, errDict(t('NOTIFICATION_LOAD_FAILED'))) : '',
    isMarkingAll: markAllMutation.isPending, isMarkingOne: markOneMutation.isPending || pendingMarkReadIds.size > 0, pendingMarkReadIds, isDismissing: dismissMutation.isPending, isCreating: createMutation.isPending,
    refetch: () => query.refetch(), selectedBranch, isAllBranches,
    markAllRead, toggleNotificationRead, dismissNotification, createNotification,
  };
}
