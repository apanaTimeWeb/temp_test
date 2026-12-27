// RESPONSIBILITY: Manage live WhatsApp logs loading, retry mutation, and TanStack Query reconciliation.
// DATA FLOW: AdminCommunicationWhatsappLogsPage -> useAdminCommunicationWhatsappLogsData -> TanStack Query -> API -> backend controller.
import {
  fetchAdminWhatsappLogs,
  fetchAdminWhatsappLogsSummary,
  retryAdminWhatsappLog,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/api/admin_communication_whatsapp_logs.api';
import {
  adminCommunicationWhatsappLogsQueryKeys,
  buildWhatsappLogsScopeKey,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/api/admin_communication_whatsapp_logs.query_keys';
import { resolveAdminCommunicationWhatsappLogsErrorMessage } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/utils/resolveAdminCommunicationWhatsappLogsErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef } from 'react';

export function useAdminCommunicationWhatsappLogsData(
  showToast: (msg: string, variant?: 'success' | 'error') => void,
  onRetrySuccess: (id: string) => void,
  filters?: { status?: string; messageType?: string; dispatchMode?: string; dateFrom?: string; dateTo?: string; search?: string }
) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const queryClient = useQueryClient();
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const currentUser = getCurrentUser('admin');
  const currentUserTenantId = typeof currentUser?.tenantId === 'string' ? currentUser.tenantId : null;
  const currentUserId = typeof currentUser?.id === 'string' ? currentUser.id : typeof currentUser?.userId === 'string' ? currentUser.userId : null;
  const branchId = !isAllBranches && selectedBranchId && selectedBranchId !== 'ALL' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? currentUserTenantId ?? null;
  const scope = useMemo(
    () => ({
      role: currentUser?.role ?? 'admin',
      libraryId,
      branchId: branchId ?? null,
      userId: currentUserId,
    }),
    [currentUser?.role, currentUserId, libraryId, branchId],
  );
  const scopeKey = buildWhatsappLogsScopeKey(scope);
  const prevScopeRef = useRef<string>(scopeKey);

  const keysRef = useRef<Record<string, string>>({});
  const getKey = useCallback((intent: string) => (keysRef.current[intent] ??= createIdempotencyKey()), []);
  const clearKey = useCallback((intent: string) => { delete keysRef.current[intent]; }, []);

  const query = useQuery({
    queryKey: adminCommunicationWhatsappLogsQueryKeys.list(scope, filters),
    queryFn: () =>
      fetchAdminWhatsappLogs({
        branchId,
        status: filters?.status,
        messageType: filters?.messageType,
        dispatchMode: filters?.dispatchMode,
        dateFrom: filters?.dateFrom,
        dateTo: filters?.dateTo,
        search: filters?.search,
      }),
    placeholderData: (previousData) => (prevScopeRef.current === scopeKey ? previousData : undefined),
  });

  const summaryQuery = useQuery({
    queryKey: adminCommunicationWhatsappLogsQueryKeys.summary(scope),
    queryFn: () => fetchAdminWhatsappLogsSummary({ branchId }),
    placeholderData: (previousData) => (prevScopeRef.current === scopeKey ? previousData : undefined),
  });

  useEffect(() => {
    prevScopeRef.current = scopeKey;
  }, [scopeKey]);

  const retryMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      retryAdminWhatsappLog(id, idempotencyKey),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminCommunicationWhatsappLogsQueryKeys.all(scope) });
    },
  });

  const logs = useMemo(() => query.data ?? [], [query.data]);

  const handleRetry = useCallback(
    (id: string) => {
      if (retryMutation.isPending) return;
      const intent = `retry:${id}`;
      void retryMutation
        .mutateAsync({ id, idempotencyKey: getKey(intent) })
        .then(() => {
          clearKey(intent);
          onRetrySuccess(id);
          showToast(t('WHATSAPP_RETRY_QUEUED', { id: id.slice(0, 8) }));
        })
        .catch((err) => {
          showToast(
            resolveAdminCommunicationWhatsappLogsErrorMessage(err, {
              network: t('WHATSAPP_LOG_ERROR_NETWORK'),
              timeout: t('WHATSAPP_LOG_ERROR_TIMEOUT'),
              generic: t('WHATSAPP_RETRY_FAILED'),
            }),
            'error',
          );
        });
    },
    [clearKey, getKey, onRetrySuccess, retryMutation, showToast, t],
  );

  const errorMessage = query.isError
    ? resolveAdminCommunicationWhatsappLogsErrorMessage(query.error, {
        network: t('WHATSAPP_LOG_ERROR_NETWORK'),
        timeout: t('WHATSAPP_LOG_ERROR_TIMEOUT'),
        generic: t('WHATSAPP_LOAD_FAILED'),
      })
    : '';

  return {
    logs,
    summary: summaryQuery.data ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    isRetrying: retryMutation.isPending,
    errorMessage,
    refetch: () => query.refetch(),
    selectedBranch,
    isAllBranches,
    handleRetry,
  };
}
