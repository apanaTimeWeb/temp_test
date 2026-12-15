'use client';
// DATA FLOW: communication_whatsapp_templates route/container -> this hook -> TanStack Query -> API -> backend controller.

import {
  createAdminWhatsappTemplate,
  deleteAdminWhatsappTemplate,
  fetchAdminWhatsappTemplates,
  updateAdminWhatsappTemplate,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.api';
import { adminCommunicationWhatsappTemplatesQueryKeys } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.query_keys';
import type { AdminCommunicationWhatsappTemplate } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/types/AdminCommunicationWhatsappTemplatesWhatsappTemplateTypes';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export default function useAdminCommunicationWhatsappTemplateState(filters?: {
  category?: string;
  search?: string;
}) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const queryClient = useQueryClient();
  const { selectedBranch } = useAdminBranch();
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? null;
  const scope = useMemo(() => ({ libraryId }), [libraryId]);

  const [activeId, setActiveId] = useState('welcome');
  const [showTest, setShowTest] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [toast, setToast] = useState('');
  const toastTimeoutRef = useRef<number | null>(null);
  const keysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intent: string) => (keysRef.current[intent] ??= createIdempotencyKey()), []);
  const clearKey = useCallback((intent: string) => { delete keysRef.current[intent]; }, []);

  useEffect(() => () => { if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current); }, []);

  const query = useQuery({
    queryKey: adminCommunicationWhatsappTemplatesQueryKeys.list(scope, filters),
    queryFn: () =>
      fetchAdminWhatsappTemplates({
        category: filters?.category,
        search: filters?.search,
      }),
    placeholderData: keepPreviousData,
  });

  const templates = useMemo(() => query.data ?? [], [query.data]);

  useEffect(() => {
    if (templates[0]?.id && !templates.some((item) => item.id === activeId)) {
      setActiveId(templates[0].id);
    }
  }, [templates, activeId]);

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      body,
      idempotencyKey,
    }: {
      id: string;
      body: { title: string; category: string; triggerEvent?: string; body: string; dispatchMode?: string };
      idempotencyKey: string;
    }) => updateAdminWhatsappTemplate(id, body, idempotencyKey),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminCommunicationWhatsappTemplatesQueryKeys.all(scope) });
    },
  });

  const createMutation = useMutation({
    mutationFn: ({
      body,
      idempotencyKey,
    }: {
      body: { templateKey: string; title: string; category: string; icon: string; triggerEvent?: string; body: string; dispatchMode: string };
      idempotencyKey: string;
    }) => createAdminWhatsappTemplate(body, idempotencyKey),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminCommunicationWhatsappTemplatesQueryKeys.all(scope) });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      deleteAdminWhatsappTemplate(id, idempotencyKey),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminCommunicationWhatsappTemplatesQueryKeys.all(scope) });
    },
  });

  const saveTemplate = (
    params: {
      editingTemplate: AdminCommunicationWhatsappTemplate | null;
      title: string;
      category: string;
      trigger: string;
      body: string;
      dispatchMode?: 'auto_api_single' | 'manual_free_web';
    },
    notify: (msg: string) => void,
    onDone: () => void,
  ) => {
    const title = params.title.trim();
    const category = params.category.trim() || 'General';
    const triggerEvent = params.trigger.trim();
    const body = params.body.trim();
    const dispatchMode = params.dispatchMode ?? 'manual_free_web';
    if (params.editingTemplate) {
      const targetId = params.editingTemplate.id;
      const intent = `update:${targetId}`;
      void updateMutation
        .mutateAsync({
          id: targetId,
          body: { title, category, triggerEvent: triggerEvent || undefined, body, dispatchMode },
          idempotencyKey: getKey(intent),
        })
        .then(() => {
          clearKey(intent);
          notify(t('WHATSAPP_TEMPLATE_UPDATED_TOAST', { title: params.title }));
          onDone();
        })
        .catch((err) => notify(err instanceof Error ? err.message : t('WHATSAPP_TEMPLATE_UPDATE_FAILED')));
    } else {
      const templateKey = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || `tmpl_${Date.now()}`;
      const intent = `create:${templateKey}`;
      void createMutation
        .mutateAsync({
          body: { templateKey, title, category, icon: '💬', triggerEvent: triggerEvent || undefined, body, dispatchMode },
          idempotencyKey: getKey(intent),
        })
        .then(() => {
          clearKey(intent);
          notify(t('WHATSAPP_TEMPLATE_CREATED_TOAST', { title: params.title }));
          onDone();
        })
        .catch((err) => notify(err instanceof Error ? err.message : t('WHATSAPP_TEMPLATE_CREATE_FAILED')));
    }
  };

  const deleteTemplate = (
    id: string,
    title: string,
    notify: (msg: string) => void,
    onDone: () => void,
  ) => {
    const intent = `delete:${id}`;
    void deleteMutation
      .mutateAsync({ id, idempotencyKey: getKey(intent) })
      .then(() => {
        clearKey(intent);
        notify(t('WHATSAPP_TEMPLATE_DELETED_TOAST', { title }));
        onDone();
      })
      .catch((err) => notify(err instanceof Error ? err.message : t('WHATSAPP_TEMPLATE_DELETE_FAILED')));
  };

  return {
    templates,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.error instanceof Error ? query.error.message : t('WHATSAPP_TEMPLATES_LOAD_FAILED'),
    isSaving: updateMutation.isPending || createMutation.isPending || deleteMutation.isPending,
    refetch: () => query.refetch(),
    activeId,
    setActiveId,
    showTest,
    setShowTest,
    testPhone,
    setTestPhone,
    toast,
    setToast,
    toastTimeoutRef,
    saveTemplate,
    deleteTemplate,
  } as const;
}
