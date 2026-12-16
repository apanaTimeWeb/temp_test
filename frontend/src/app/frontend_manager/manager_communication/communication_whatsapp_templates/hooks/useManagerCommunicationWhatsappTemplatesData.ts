'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 WhatsApp templates -> whatsapp_templates.api -> backend.

import {
  fetchManagerWhatsappTemplates,
  sendTestManagerWhatsappTemplate,
  updateManagerWhatsappTemplate,
  type FetchManagerWhatsappTemplatesParams,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/api/manager_communication_whatsapp_templates.api';
import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/api/manager_communication_whatsapp_templates.query_keys';
import type { Template } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, type SetStateAction } from 'react';
import { toast } from 'sonner';

export interface UseManagerCommunicationWhatsappTemplatesDataOptions extends FetchManagerWhatsappTemplatesParams {
  libraryId?: string;
}

export function useManagerCommunicationWhatsappTemplatesData(
  options: UseManagerCommunicationWhatsappTemplatesDataOptions = {},
) {
  const queryClient = useQueryClient();
  const saveKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const testKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const queryParams = useMemo<FetchManagerWhatsappTemplatesParams>(
    () => ({ category: options.category, search: options.search }),
    [options.category, options.search],
  );
  const listKey = MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.list(options.libraryId, queryParams);

  const query = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<Template[]> => {
      const res = await fetchManagerWhatsappTemplates(queryParams);
      if (!res.success) {
        const msg = res.message || 'Failed to load WhatsApp templates.';
        toast.error(msg, { id: 'manager-whatsapp-templates-fetch-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  const setTemplates = useCallback(
    (updater: SetStateAction<Template[]>) => {
      queryClient.setQueryData<Template[]>(listKey, (prev = []) =>
        typeof updater === 'function' ? updater(prev) : updater,
      );
    },
    [listKey, queryClient],
  );

  const saveMutation = useMutation({
    mutationFn: async (input: { id: string; body: string; title?: string }) => {
      const signature = `${input.id}|${input.body}`;
      if (!saveKeyRef.current || saveKeyRef.current.signature !== signature) {
        saveKeyRef.current = { signature, key: createIdempotencyKey() };
      }
      const res = await updateManagerWhatsappTemplate(
        input.id,
        { body: input.body, title: input.title },
        saveKeyRef.current.key,
      );
      if (!res.success) throw new Error(res.message || 'Failed to save WhatsApp template.');
      return res.data;
    },
    onSuccess: async () => {
      saveKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to save WhatsApp template.', {
        id: 'manager-wa-tpl-save-err',
      });
    },
  });

  const sendTestMutation = useMutation({
    mutationFn: async (input: { id: string; phone: string; renderedMessage?: string }) => {
      const signature = `${input.id}|${input.phone}|${input.renderedMessage ?? ''}`;
      if (!testKeyRef.current || testKeyRef.current.signature !== signature) {
        testKeyRef.current = { signature, key: createIdempotencyKey() };
      }
      const res = await sendTestManagerWhatsappTemplate(
        input.id,
        { phone: input.phone, renderedMessage: input.renderedMessage },
        testKeyRef.current.key,
      );
      if (!res.success) throw new Error(res.message || 'Failed to send test WhatsApp message.');
      return res.data;
    },
    onSuccess: () => {
      testKeyRef.current = null;
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to send test WhatsApp message.', {
        id: 'manager-wa-tpl-test-err-live',
      });
    },
  });

  return {
    templates: query.data ?? [],
    setTemplates,
    saveTemplate: saveMutation.mutateAsync,
    sendTest: sendTestMutation.mutateAsync,
    isSaving: saveMutation.isPending,
    isSendingTest: sendTestMutation.isPending,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error instanceof Error ? query.error.message : null,
    refetch: query.refetch,
  };
}
