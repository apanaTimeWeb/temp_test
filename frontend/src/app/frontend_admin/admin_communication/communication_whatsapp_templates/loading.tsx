'use client';
// RESPONSIBILITY: Structural loading skeleton matching WhatsApp templates KPI and card grid layout.

import {
  ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_SKELETON_CARDS,
  ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_SKELETON_KPIS,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/constants/AdminCommunicationWhatsappTemplatesConstants';
import { useTranslations } from 'next-intl';

export default function Loading() {
  const t = useTranslations('ADMIN_NAVIGATION');
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={t('LOADING_PAGE')}
      className="min-w-0 space-y-6 p-1"
    >
      <span className="sr-only">{t('LOADING_PAGE')}</span>
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-60 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-4 w-80 max-w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
        </div>
        <div className="h-11 w-40 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_SKELETON_KPIS.map((id) => (
          <div
            key={id}
            className="h-24 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
          />
        ))}
      </div>
      <div className="h-16 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_SKELETON_CARDS.map((id) => (
          <div
            key={id}
            className="h-64 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}
