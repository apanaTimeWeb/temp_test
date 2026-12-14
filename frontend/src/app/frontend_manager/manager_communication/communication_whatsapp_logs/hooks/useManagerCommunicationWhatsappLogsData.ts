'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 WhatsApp logs -> whatsapp_logs.api -> backend.

import {
  fetchManagerWhatsappLogs,
  resendManagerWhatsappLog,
  type FetchManagerWhatsappLogsParams,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/api/manager_communication_whatsapp_logs.api';
import { MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/api/manager_communication_whatsapp_logs.query_keys';
import type { WaLog } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/types/ManagerCommunicationWhatsappLogsComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

export interface UseManagerCommunicationWhatsappLogsDataOptions extends FetchManagerWhatsappLogsParams {
  libraryId?: string;
}

export function useManagerCommunicationWhatsappLogsData(options: UseManagerCommunicationWhatsappLogsDataOptions = {}) {
  const queryClient = useQueryClient();
  const resendKeyRef = useRef<{ id: string; key: string } | null>(null);

  const queryParams = useMemo<FetchManagerWhatsappLogsParams>(
    () => ({ status: options.status, search: options.search }),
    [options.status, options.search],
  );
  const listKey = MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.list(options.libraryId, queryParams);

  const query = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<WaLog[]> => {
      const res = await fetchManagerWhatsappLogs(queryParams);
      if (!res.success) {
        const msg = res.message || 'Failed to load WhatsApp logs.';
        toast.error(msg, { id: 'manager-whatsapp-logs-fetch-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  const resendMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!resendKeyRef.current || resendKeyRef.current.id !== id) {
        resendKeyRef.current = { id, key: createIdempotencyKey() };
      }
      const res = await resendManagerWhatsappLog(id, resendKeyRef.current.key);
      if (!res.success) throw new Error(res.message || 'Failed to resend WhatsApp message.');
      return res.data;
    },
    onSuccess: async () => {
      resendKeyRef.current = null;
      toast.success('WhatsApp message re-queued for delivery', { id: 'manager-wa-logs-resend' });
      await queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to resend WhatsApp message.', {
        id: 'manager-wa-logs-resend-err',
      });
    },
  });

  const refreshLogs = useCallback(async () => {
    try {
      await queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.all });
      toast.success('WhatsApp delivery logs feed refreshed', { id: 'manager-wa-logs-refresh' });
    } catch {
      toast.error('Failed to refresh WhatsApp delivery logs', { id: 'manager-wa-logs-refresh-err' });
    }
  }, [queryClient]);

  return {
    logs: query.data ?? [],
    refreshLogs,
    resendLog: resendMutation.mutateAsync,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isResending: resendMutation.isPending,
    error: query.error instanceof Error ? query.error.message : null,
  };
}
