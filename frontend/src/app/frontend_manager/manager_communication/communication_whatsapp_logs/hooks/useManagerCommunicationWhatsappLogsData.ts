'use client';
// RESPONSIBILITY: Scoped TanStack Query v5 hook for WhatsApp logs read, refresh, and idempotent resend.

import {
  fetchManagerWhatsappLogs,
  resendManagerWhatsappLog,
  type FetchManagerWhatsappLogsParams,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/api/manager_communication_whatsapp_logs.api';
import { MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/api/manager_communication_whatsapp_logs.query_keys';
import type {
  ManagerWhatsappLogsTenantScope,
  WaLog,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/types/ManagerCommunicationWhatsappLogsComponentTypes';
import {
  resolveWhatsappLogsErrorKey,
  WhatsappLogsRequestError,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/utils/ManagerCommunicationWhatsappLogsUtilities';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

export interface UseManagerCommunicationWhatsappLogsDataOptions extends FetchManagerWhatsappLogsParams {
  libraryId?: string;
}

export function useManagerCommunicationWhatsappLogsData(
  options: UseManagerCommunicationWhatsappLogsDataOptions = {},
) {
  const queryClient = useQueryClient();
  const tUi = useTranslations('manager.manager_whatsapp_logs.ui');
  const tErrors = useTranslations('manager.manager_whatsapp_logs.errors');
  const resendKeyRef = useRef<{ id: string; key: string } | null>(null);
  const user = getCurrentUser('manager');

  const scope = useMemo<ManagerWhatsappLogsTenantScope>(
    () => ({
      tenantId: options.libraryId ?? user?.tenantId ?? user?.libraryId,
      branchId: options.branchId ?? user?.branchId ?? undefined,
      userId: user?.id,
    }),
    [options.branchId, options.libraryId, user?.branchId, user?.id, user?.libraryId, user?.tenantId],
  );

  const queryParams = useMemo<FetchManagerWhatsappLogsParams>(
    () => ({
      branchId: scope.branchId,
      status: options.status,
      messageType: options.messageType,
      dispatchMode: options.dispatchMode,
      dateFrom: options.dateFrom,
      dateTo: options.dateTo,
      search: options.search,
    }),
    [options.dateFrom, options.dateTo, options.dispatchMode, options.messageType, options.search, options.status, scope.branchId],
  );

  const query = useQuery({
    queryKey: [
      ...MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.list(scope, {
        status: queryParams.status,
        search: queryParams.search,
      }),
      queryParams.messageType ?? '',
      queryParams.dispatchMode ?? '',
      queryParams.dateFrom ?? '',
      queryParams.dateTo ?? '',
    ],
    staleTime: 30_000,
    queryFn: async (): Promise<WaLog[]> => {
      const res = await fetchManagerWhatsappLogs(queryParams);
      if (!res.success) {
        throw new WhatsappLogsRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED');
      }
      return res.data;
    },
  });

  const invalidateAll = useCallback(
    () => queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.all(scope) }),
    [queryClient, scope],
  );

  const resendMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!resendKeyRef.current || resendKeyRef.current.id !== id) {
        resendKeyRef.current = { id, key: createIdempotencyKey() };
      }
      const res = await resendManagerWhatsappLog(id, resendKeyRef.current.key);
      if (!res.success) {
        throw new WhatsappLogsRequestError(res.statusCode, res.errorCode || 'RESEND_FAILED');
      }
      return res.data;
    },
    onSuccess: async () => {
      resendKeyRef.current = null;
      toast.success(tUi('toast_resend_success'), { id: 'manager-wa-logs-resend' });
      await invalidateAll();
    },
    onError: (err) => {
      toast.error(tErrors(resolveWhatsappLogsErrorKey(err, 'RESEND_FAILED')), {
        id: 'manager-wa-logs-resend-err',
      });
    },
  });

  const refreshLogs = useCallback(async () => {
    try {
      const result = await query.refetch();
      if (result.isError) {
        toast.error(tErrors(resolveWhatsappLogsErrorKey(result.error, 'REFRESH_FAILED')), {
          id: 'manager-wa-logs-refresh-err',
        });
        return;
      }
      toast.success(tUi('toast_refresh_success'), { id: 'manager-wa-logs-refresh' });
    } catch {
      toast.error(tErrors('REFRESH_FAILED'), { id: 'manager-wa-logs-refresh-err' });
    }
  }, [query, tErrors, tUi]);

  return {
    logs: query.data ?? [],
    refreshLogs,
    resendLog: resendMutation.mutateAsync,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isResending: resendMutation.isPending,
    errorKey: query.isError ? resolveWhatsappLogsErrorKey(query.error, 'LOAD_FAILED') : null,
  };
}
