'use client';
// DATA FLOW: communication_whatsapp_templates route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.

import { ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_DEMO_DATA } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/config/admin_communication_whatsapp_templates.demo_data';
import {
  createAdminWhatsappTemplate,
  fetchAdminWhatsappTemplates,
  updateAdminWhatsappTemplate,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.api';
import type { AdminCommunicationWhatsappTemplate } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/types/AdminCommunicationWhatsappTemplatesWhatsappTemplateTypes';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useEffect, useRef, useState } from 'react';
import { toast as sonnerToast } from 'sonner';

export default function useAdminCommunicationWhatsappTemplateState() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [templates, setTemplates] = useState<AdminCommunicationWhatsappTemplate[]>(() =>
    isDemoMode ? ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_DEMO_DATA : []
  );
  const [activeId, setActiveId] = useState('welcome');
  const [showTest, setShowTest] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [toast, setToast] = useState('');
  const toastTimeoutRef = useRef<number | null>(null);

  // Effect contract: fetch live WhatsApp templates when not in demo mode; cleanup prevents stale updates.
  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminWhatsappTemplates()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          sonnerToast.error(res.message || 'Failed to load WhatsApp templates', { id: 'admin-whatsapp-templates-load-error' });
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
      })
      .catch((err) => {
        if (active) {
          setTemplates([]);
          sonnerToast.error(err instanceof Error ? err.message : 'Failed to load WhatsApp templates', { id: 'admin-whatsapp-templates-load-error' });
        }
      });
    return () => { active = false; };
  }, [isDemoMode]);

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
    if (!isDemoMode) {
      if (params.editingTemplate) {
        const targetId = params.editingTemplate.id;
        void updateAdminWhatsappTemplate(targetId, { title, category, triggerEvent: triggerEvent || undefined, body }, createIdempotencyKey())
          .then((res) => {
            if (!res.success) { notify(res.message || 'Failed to update template'); return; }
            setTemplates((prev) => prev.map((tmpl) => (tmpl.id === targetId ? { ...tmpl, customTitle: title, category, triggerEvent, body } : tmpl)));
            notify(`Template "${params.title}" updated successfully`);
            onDone();
          })
          .catch((err) => notify(err instanceof Error ? err.message : 'Failed to update template'));
      } else {
        const templateKey = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || `tmpl_${Date.now()}`;
        void createAdminWhatsappTemplate({ templateKey, title, category, icon: '💬', triggerEvent: triggerEvent || undefined, body, dispatchMode: 'MANUAL_FREE_WEB' }, createIdempotencyKey())
          .then((res) => {
            if (!res.success) { notify(res.message || 'Failed to create template'); return; }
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
      return;
    }
    if (params.editingTemplate) {
      const targetId = params.editingTemplate.id;
      setTemplates((prev) => prev.map((tmpl) => (tmpl.id === targetId ? { ...tmpl, customTitle: title, category, triggerEvent, body } : tmpl)));
      notify(`Template "${params.title}" updated successfully`);
    } else {
      const newTmpl: AdminCommunicationWhatsappTemplate = {
        id: `custom_${Date.now()}`, labelKey: 'WHATSAPP_TEMPLATE_NOTICE', customTitle: title, icon: '💬', category, triggerEvent, dispatchMode: 'manual_free_web', body,
      };
      setTemplates((prev) => [newTmpl, ...prev]);
      notify(`Template "${params.title}" created successfully`);
    }
    onDone();
  };

  return { templates, setTemplates, activeId, setActiveId, showTest, setShowTest, testPhone, setTestPhone, toast, setToast, toastTimeoutRef, saveTemplate } as const;
}
