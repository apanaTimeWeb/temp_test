'use client';
// RESPONSIBILITY: TanStack Query mutations and idempotent intent keys for WhatsApp templates.

import {
  createAdminWhatsappTemplate,
  deleteAdminWhatsappTemplate,
  updateAdminWhatsappTemplate,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.api';
import {
  adminCommunicationWhatsappTemplatesQueryKeys,
  type QueryTenantScope,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.query_keys';
import type { AdminCommunicationWhatsappTemplate } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/types/AdminCommunicationWhatsappTemplatesWhatsappTemplateTypes';
import { resolveAdminCommunicationWhatsappTemplatesErrorMessage } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/utils/resolveAdminCommunicationWhatsappTemplatesErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';

export interface SaveWhatsappTemplateParams {
  editingTemplate: AdminCommunicationWhatsappTemplate | null;
  title: string;
  category: string;
  trigger: string;
  body: string;
  dispatchMode?: 'auto_api_single' | 'manual_free_web';
}

type UpdateVars = {
  id: string;
  body: { title: string; category: string; triggerEvent?: string; body: string; dispatchMode?: string };
  idempotencyKey: string;
};
type CreateVars = {
  body: { templateKey: string; title: string; category: string; icon: string; triggerEvent?: string; body: string; dispatchMode: string };
  idempotencyKey: string;
};

export function useAdminCommunicationWhatsappTemplatesMutations(scope: QueryTenantScope) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const queryClient = useQueryClient();
  const keysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intent: string) => (keysRef.current[intent] ??= createIdempotencyKey()), []);
  const clearKey = useCallback((intent: string) => { delete keysRef.current[intent]; }, []);
  const invalidateAll = () =>
    queryClient.invalidateQueries({ queryKey: adminCommunicationWhatsappTemplatesQueryKeys.all(scope) });
  const formatErr = (err: unknown, genericKey: string) =>
    resolveAdminCommunicationWhatsappTemplatesErrorMessage(err, {
      network: t('WHATSAPP_TEMPLATE_ERROR_NETWORK'),
      timeout: t('WHATSAPP_TEMPLATE_ERROR_TIMEOUT'),
      generic: t(genericKey),
    });

  const updateMutation = useMutation({
    mutationFn: ({ id, body, idempotencyKey }: UpdateVars) => updateAdminWhatsappTemplate(id, body, idempotencyKey),
    onSuccess: invalidateAll,
  });
  const createMutation = useMutation({
    mutationFn: ({ body, idempotencyKey }: CreateVars) => createAdminWhatsappTemplate(body, idempotencyKey),
    onSuccess: invalidateAll,
  });
  const deleteMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => deleteAdminWhatsappTemplate(id, idempotencyKey),
    onSuccess: invalidateAll,
  });

  const isSaving = updateMutation.isPending || createMutation.isPending || deleteMutation.isPending;

  const saveTemplate = (params: SaveWhatsappTemplateParams, notify: (msg: string) => void, onDone: () => void) => {
    if (isSaving) return;
    const title = params.title.trim();
    const category = params.category.trim() || 'General';
    const triggerEvent = params.trigger.trim() || undefined;
    const body = params.body.trim();
    const dispatchMode = params.dispatchMode ?? 'manual_free_web';
    if (params.editingTemplate) {
      const targetId = params.editingTemplate.id;
      const updateBody = { title, category, triggerEvent, body, dispatchMode };
      const intent = `update:${targetId}:${JSON.stringify(updateBody)}`;
      void updateMutation
        .mutateAsync({ id: targetId, body: updateBody, idempotencyKey: getKey(intent) })
        .then(() => { clearKey(intent); notify(t('WHATSAPP_TEMPLATE_UPDATED_TOAST', { title: params.title })); onDone(); })
        .catch((err) => notify(formatErr(err, 'WHATSAPP_TEMPLATE_UPDATE_FAILED')));
      return;
    }
    const templateKey =
      title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || `tmpl_${Date.now()}`;
    const createBody = { templateKey, title, category, icon: '💬', triggerEvent, body, dispatchMode };
    const intent = `create:${templateKey}:${JSON.stringify(createBody)}`;
    void createMutation
      .mutateAsync({ body: createBody, idempotencyKey: getKey(intent) })
      .then(() => { clearKey(intent); notify(t('WHATSAPP_TEMPLATE_CREATED_TOAST', { title: params.title })); onDone(); })
      .catch((err) => notify(formatErr(err, 'WHATSAPP_TEMPLATE_CREATE_FAILED')));
  };

  const deleteTemplate = (id: string, title: string, notify: (msg: string) => void, onDone: () => void) => {
    if (isSaving) return;
    const intent = `delete:${id}`;
    void deleteMutation
      .mutateAsync({ id, idempotencyKey: getKey(intent) })
      .then(() => { clearKey(intent); notify(t('WHATSAPP_TEMPLATE_DELETED_TOAST', { title })); onDone(); })
      .catch((err) => notify(formatErr(err, 'WHATSAPP_TEMPLATE_DELETE_FAILED')));
  };

  return { isSaving, saveTemplate, deleteTemplate } as const;
}
