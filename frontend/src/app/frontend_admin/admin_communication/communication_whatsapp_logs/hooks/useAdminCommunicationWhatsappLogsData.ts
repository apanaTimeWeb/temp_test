// RESPONSIBILITY: Manage live WhatsApp logs loading, retry mutation, and TanStack Query reconciliation.
// DATA FLOW: AdminCommunicationWhatsappLogsPage -> useAdminCommunicationWhatsappLogsData -> TanStack Query -> API -> backend controller.
import {
  fetchAdminWhatsappLogs,
  retryAdminWhatsappLog,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/api/admin_communication_whatsapp_logs.api';
import { adminCommunicationWhatsappLogsQueryKeys } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/api/admin_communication_whatsapp_logs.query_keys';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';

export function useAdminCommunicationWhatsappLogsData(
  showToast: (msg: string) => void,
  onRetrySuccess: (id: string) => void,
  filters?: { status?: string; messageType?: string; dispatchMode?: string; dateFrom?: string; dateTo?: string; search?: string }
) {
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
    placeholderData: keepPreviousData,
  });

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
      const intent = `retry:${id}`;
      void retryMutation
        .mutateAsync({ id, idempotencyKey: getKey(intent) })
        .then(() => {
          clearKey(intent);
          onRetrySuccess(id);
          showToast(t('WHATSAPP_RETRY_QUEUED', { id }));
        })
        .catch((err) => {
          showToast(err instanceof ApiResponseError ? err.message : t('WHATSAPP_RETRY_FAILED'));
        });
    },
    [clearKey, getKey, onRetrySuccess, retryMutation, showToast, t],
  );

  return {
    logs,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.error instanceof ApiResponseError ? query.error.message : t('WHATSAPP_LOAD_FAILED'),
    refetch: () => query.refetch(),
    selectedBranch,
    isAllBranches,
    handleRetry,
  };
}
