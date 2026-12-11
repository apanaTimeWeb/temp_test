'use client';
// DATA FLOW: communication_whatsapp_templates route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.

import { ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_DEMO_DATA } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/config/admin_communication_whatsapp_templates.demo_data';
import { fetchAdminWhatsappTemplates } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.api';
import type { AdminCommunicationWhatsappTemplate } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/types/AdminCommunicationWhatsappTemplatesWhatsappTemplateTypes';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useEffect, useRef, useState } from 'react';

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
  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminWhatsappTemplates()
      .then((res) => {
        if (!active || !res.success) return;
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? ((res.data as { items: unknown[] }).items)
            : [];
        const mapped = rows as AdminCommunicationWhatsappTemplate[];
        setTemplates(mapped);
        if (mapped[0]?.id) setActiveId(mapped[0].id);
      })
      .catch(() => {
        if (active) setTemplates([]);
      });
    return () => {
      active = false;
    };
  }, [isDemoMode]);
  useEffect(() => () => { if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current); }, []);
  return { templates, setTemplates, activeId, setActiveId, showTest, setShowTest, testPhone, setTestPhone, toast, setToast, toastTimeoutRef } as const;
}
