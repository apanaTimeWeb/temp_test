'use client';
// DATA FLOW: communication_whatsapp_templates page -> this hook -> whatsapp_templates.api -> backend; surfaces fetch errors cleanly.

import { fetchManagerWhatsappTemplates } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/api/manager_communication_whatsapp_templates.api';
import {
  MANAGER_COMMUNICATION_SAMPLE_WHATSAPP_TEMPLATES,
  type Template,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/hooks/ManagerCommunicationWhatsappTemplatesDemoRepository';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useManagerCommunicationWhatsappTemplatesData(isDemoMode: boolean) {
  const [templates, setTemplates] = useState<Template[]>(() =>
    isDemoMode ? MANAGER_COMMUNICATION_SAMPLE_WHATSAPP_TEMPLATES : [],
  );

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerWhatsappTemplates()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load WhatsApp templates.', {
            id: 'manager-whatsapp-templates-fetch-error',
          });
          return;
        }
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? (res.data as { items: unknown[] }).items
            : [];
        setTemplates(rows as Template[]);
      })
      .catch((err) => {
        if (active) {
          setTemplates([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load WhatsApp templates.', {
            id: 'manager-whatsapp-templates-fetch-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  return { templates, setTemplates };
}
