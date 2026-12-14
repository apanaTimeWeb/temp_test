'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 WhatsApp templates -> whatsapp_templates.api -> backend.

import {
  fetchManagerWhatsappTemplates,
  type FetchManagerWhatsappTemplatesParams,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/api/manager_communication_whatsapp_templates.api';
import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/api/manager_communication_whatsapp_templates.query_keys';
import type { Template } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, type SetStateAction } from 'react';
import { toast } from 'sonner';

export interface UseManagerCommunicationWhatsappTemplatesDataOptions extends FetchManagerWhatsappTemplatesParams {
  libraryId?: string;
}

export function useManagerCommunicationWhatsappTemplatesData(
  options: UseManagerCommunicationWhatsappTemplatesDataOptions = {},
) {
  const queryClient = useQueryClient();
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

  return {
    templates: query.data ?? [],
    setTemplates,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error instanceof Error ? query.error.message : null,
  };
}
