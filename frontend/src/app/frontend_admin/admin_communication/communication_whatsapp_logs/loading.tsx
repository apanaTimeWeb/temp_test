'use client';
// RESPONSIBILITY: Structural loading skeleton matching WhatsApp logs KPI and table layout.

import {
  ADMIN_COMMUNICATION_WHATSAPP_LOGS_SKELETON_KPIS,
  ADMIN_COMMUNICATION_WHATSAPP_LOGS_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/constants/admin_communication_whatsapp_logs.constants';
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
          <div className="h-8 w-56 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-4 w-72 max-w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
        </div>
        <div className="flex gap-2">
          <div className="h-11 w-28 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-11 w-28 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_COMMUNICATION_WHATSAPP_LOGS_SKELETON_KPIS.map((id) => (
          <div
            key={id}
            className="h-24 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
          />
        ))}
      </div>
      <div className="h-16 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
      <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
        {ADMIN_COMMUNICATION_WHATSAPP_LOGS_SKELETON_ROWS.map((id) => (
          <div
            key={id}
            className="h-12 rounded-xl bg-skeleton-base motion-safe:animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}
