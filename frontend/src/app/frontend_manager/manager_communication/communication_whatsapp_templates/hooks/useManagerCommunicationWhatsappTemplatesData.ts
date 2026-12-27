'use client';
// RESPONSIBILITY: Scoped TanStack Query v5 hook for WhatsApp templates list, optimistic-locked save, and test dispatch.

import {
  fetchManagerWhatsappTemplates,
  resetManagerWhatsappTemplateDefault,
  sendTestManagerWhatsappTemplate,
  updateManagerWhatsappTemplate,
  type FetchManagerWhatsappTemplatesParams,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/api/manager_communication_whatsapp_templates.api';
import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/api/manager_communication_whatsapp_templates.query_keys';
import type {
  ManagerWhatsappTemplatesTenantScope,
  Template,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import {
  resolveWhatsappTemplatesErrorKey,
  WhatsappTemplatesRequestError,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/utils/ManagerCommunicationWhatsappTemplatesErrorHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

const TEMPLATE_EDITOR_ROLES = new Set(['ADMIN', 'LIBRARY_OWNER', 'OWNER']);

export interface UseManagerCommunicationWhatsappTemplatesDataOptions extends FetchManagerWhatsappTemplatesParams {
  libraryId?: string;
}

export function useManagerCommunicationWhatsappTemplatesData(
  options: UseManagerCommunicationWhatsappTemplatesDataOptions = {},
) {
  const queryClient = useQueryClient();
  const tErrors = useTranslations('manager.manager_whatsapp_templates.errors');
  const saveKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const resetKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const testKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const user = getCurrentUser('manager');

  const canEdit = useMemo(() => {
    const rawRole = (user as { role?: string; roles?: string[] } | null);
    const list = Array.isArray(rawRole?.roles) ? rawRole.roles : rawRole?.role ? [rawRole.role] : [];
    return list.some((r) => TEMPLATE_EDITOR_ROLES.has(String(r).trim().toUpperCase()));
  }, [user]);

  const scope = useMemo<ManagerWhatsappTemplatesTenantScope>(
    () => ({
      tenantId: options.libraryId ?? user?.tenantId ?? user?.libraryId,
      branchId: user?.branchId ?? undefined,
      userId: user?.id,
    }),
    [options.libraryId, user?.branchId, user?.id, user?.libraryId, user?.tenantId],
  );

  const queryParams = useMemo<FetchManagerWhatsappTemplatesParams>(
    () => ({ category: options.category, search: options.search }),
    [options.category, options.search],
  );
  const listKey = MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.list(scope, queryParams);

  const query = useQuery({
    queryKey: listKey,
    staleTime: 30_000,
    queryFn: async (): Promise<Template[]> => {
      const res = await fetchManagerWhatsappTemplates(queryParams);
      if (!res.success) {
        throw new WhatsappTemplatesRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED');
      }
      return res.data;
    },
  });

  const invalidateAll = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.all(scope),
      }),
    [queryClient, scope],
  );

  const saveMutation = useMutation({
    mutationFn: async (input: { id: string; body: string; title?: string; expectedRevision: number }) => {
      const signature = `${input.id}|${input.expectedRevision}|${input.title ?? ''}|${input.body}`;
      if (!saveKeyRef.current || saveKeyRef.current.signature !== signature) {
        saveKeyRef.current = { signature, key: createIdempotencyKey() };
      }
      const res = await updateManagerWhatsappTemplate(
        input.id,
        { body: input.body, title: input.title, expectedRevision: input.expectedRevision },
        saveKeyRef.current.key,
      );
      if (!res.success) {
        throw new WhatsappTemplatesRequestError(res.statusCode, res.errorCode || 'SAVE_FAILED');
      }
      return res.data;
    },
    onSuccess: async () => {
      saveKeyRef.current = null;
      await Promise.all([
        invalidateAll(),
        queryClient.invalidateQueries({ queryKey: ['manager', 'communication', 'notification_center'] }),
      ]);
    },
    onError: (err) => {
      toast.error(tErrors(resolveWhatsappTemplatesErrorKey(err, 'SAVE_FAILED')), {
        id: 'manager-wa-tpl-save-err',
      });
    },
  });

  const resetDefaultMutation = useMutation({
    mutationFn: async (input: { id: string; expectedRevision: number }) => {
      const signature = `${input.id}|${input.expectedRevision}`;
      if (!resetKeyRef.current || resetKeyRef.current.signature !== signature) {
        resetKeyRef.current = { signature, key: createIdempotencyKey() };
      }
      const res = await resetManagerWhatsappTemplateDefault(input.id, input.expectedRevision, resetKeyRef.current.key);
      if (!res.success) {
        throw new WhatsappTemplatesRequestError(res.statusCode, res.errorCode || 'SAVE_FAILED');
      }
      return res.data;
    },
    onSuccess: async () => {
      resetKeyRef.current = null;
      await Promise.all([
        invalidateAll(),
        queryClient.invalidateQueries({ queryKey: ['manager', 'communication', 'notification_center'] }),
      ]);
    },
    onError: (err) => {
      toast.error(tErrors(resolveWhatsappTemplatesErrorKey(err, 'SAVE_FAILED')), {
        id: 'manager-wa-tpl-reset-err',
      });
    },
  });

  const sendTestMutation = useMutation({
    mutationFn: async (input: { id: string; phone: string }) => {
      const signature = `${input.id}|${input.phone}`;
      if (!testKeyRef.current || testKeyRef.current.signature !== signature) {
        testKeyRef.current = { signature, key: createIdempotencyKey() };
      }
      const res = await sendTestManagerWhatsappTemplate(
        input.id,
        { phone: input.phone, branchId: scope.branchId },
        testKeyRef.current.key,
      );
      if (!res.success) {
        throw new WhatsappTemplatesRequestError(res.statusCode, res.errorCode || 'TEST_FAILED');
      }
      return res.data;
    },
    onSuccess: async () => {
      testKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ['manager', 'communication', 'whatsapp_logs'] });
    },
    onError: (err) => {
      toast.error(tErrors(resolveWhatsappTemplatesErrorKey(err, 'TEST_FAILED')), {
        id: 'manager-wa-tpl-test-err-live',
      });
    },
  });

  return {
    templates: query.data ?? [],
    canEdit,
    saveTemplate: saveMutation.mutateAsync,
    resetTemplateDefault: resetDefaultMutation.mutateAsync,
    sendTest: sendTestMutation.mutateAsync,
    isSaving: saveMutation.isPending,
    isResettingDefault: resetDefaultMutation.isPending,
    isSendingTest: sendTestMutation.isPending,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    errorKey: query.isError ? resolveWhatsappTemplatesErrorKey(query.error, 'LOAD_FAILED') : null,
    refetch: query.refetch,
  };
}
