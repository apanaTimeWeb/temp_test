'use client';
// DATA FLOW: communication_whatsapp_templates route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.

import {
  createAdminWhatsappTemplate,
  fetchAdminWhatsappTemplates,
  updateAdminWhatsappTemplate,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.api';
import type { AdminCommunicationWhatsappTemplate } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/types/AdminCommunicationWhatsappTemplatesWhatsappTemplateTypes';
import { createIdempotencyKey } from '@/lib/api';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast as sonnerToast } from 'sonner';

export default function useAdminCommunicationWhatsappTemplateState() {
  const [templates, setTemplates] = useState<AdminCommunicationWhatsappTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeId, setActiveId] = useState('welcome');
  const [showTest, setShowTest] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [toast, setToast] = useState('');
  const toastTimeoutRef = useRef<number | null>(null);
  const keysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intent: string) => (keysRef.current[intent] ??= createIdempotencyKey()), []);
  const clearKey = useCallback((intent: string) => { delete keysRef.current[intent]; }, []);

  const loadTemplates = useCallback(async (isMounted?: () => boolean) => {
    setIsLoading(true);
    setIsError(false);
    setErrorMessage(null);
    try {
      const res = await fetchAdminWhatsappTemplates();
      if (isMounted && !isMounted()) return;
      if (!res.success) {
        const msg = res.message || 'Failed to load WhatsApp templates';
        setIsError(true);
        setErrorMessage(msg);
        sonnerToast.error(msg, { id: 'admin-whatsapp-templates-load-error' });
        return;
      }
      const rows = Array.isArray(res.data)
        ? res.data
        : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
          ? ((res.data as { items: unknown[] }).items)
          : [];
      const mapped = rows as AdminCommunicationWhatsappTemplate[];
      setTemplates(mapped);
      if (mapped[0]?.id) setActiveId(mapped[0].id);
    } catch (err) {
      if (isMounted && !isMounted()) return;
      const msg = err instanceof Error ? err.message : 'Failed to load WhatsApp templates';
      setTemplates([]);
      setIsError(true);
      setErrorMessage(msg);
      sonnerToast.error(msg, { id: 'admin-whatsapp-templates-load-error' });
    } finally {
      if (!isMounted || isMounted()) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void loadTemplates(() => active);
    return () => { active = false; };
  }, [loadTemplates]);

  useEffect(() => () => { if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current); }, []);

  const saveTemplate = (
    params: { editingTemplate: AdminCommunicationWhatsappTemplate | null; title: string; category: string; trigger: string; body: string },
    notify: (msg: string) => void,
    onDone: () => void,
  ) => {
    const title = params.title.trim();
    const category = params.category.trim() || 'General';
    const triggerEvent = params.trigger.trim();
    const body = params.body.trim();
    if (params.editingTemplate) {
      const targetId = params.editingTemplate.id;
      const intent = `update:${targetId}`;
      void updateAdminWhatsappTemplate(targetId, { title, category, triggerEvent: triggerEvent || undefined, body }, getKey(intent))
        .then((res) => {
          if (!res.success) { notify(res.message || 'Failed to update template'); return; }
          clearKey(intent);
          setTemplates((prev) => prev.map((tmpl) => (tmpl.id === targetId ? { ...tmpl, customTitle: title, category, triggerEvent, body } : tmpl)));
          notify(`Template "${params.title}" updated successfully`);
          onDone();
        })
        .catch((err) => notify(err instanceof Error ? err.message : 'Failed to update template'));
    } else {
      const templateKey = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || `tmpl_${Date.now()}`;
      const intent = `create:${templateKey}`;
      void createAdminWhatsappTemplate({ templateKey, title, category, icon: '💬', triggerEvent: triggerEvent || undefined, body, dispatchMode: 'MANUAL_FREE_WEB' }, getKey(intent))
        .then((res) => {
          if (!res.success) { notify(res.message || 'Failed to create template'); return; }
          clearKey(intent);
          const createdId = res.data && typeof res.data === 'object' && 'id' in res.data ? String((res.data as Record<string, unknown>).id) : `custom_${Date.now()}`;
          const newTmpl: AdminCommunicationWhatsappTemplate = {
            id: createdId as AdminCommunicationWhatsappTemplate['id'],
            labelKey: 'WHATSAPP_TEMPLATE_NOTICE', customTitle: title, icon: '💬', category, triggerEvent, dispatchMode: 'manual_free_web', body,
          };
          setTemplates((prev) => [newTmpl, ...prev]);
          notify(`Template "${params.title}" created successfully`);
          onDone();
        })
        .catch((err) => notify(err instanceof Error ? err.message : 'Failed to create template'));
    }
  };

  return { templates, isLoading, isError, errorMessage, refetch: () => loadTemplates(), setTemplates, activeId, setActiveId, showTest, setShowTest, testPhone, setTestPhone, toast, setToast, toastTimeoutRef, saveTemplate } as const;
}
