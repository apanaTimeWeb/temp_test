'use client';

import { ADMIN_SETTINGS_SUPPORT_SKELETON_ROWS } from '@/app/frontend_admin/admin_settings/settings_support/constants/admin_settings_support.constants';
import { useTranslations } from 'next-intl';

export default function Loading() {
  const t = useTranslations('ADMIN_NAVIGATION');
  return (
    <div role="status" aria-busy="true" aria-label={t('LOADING_PAGE')} className="min-w-0 space-y-6">
      <span className="sr-only">{t('LOADING_PAGE')}</span>
      <div className="space-y-2">
        <div className="h-5 w-36 rounded-full bg-surface-highlight motion-safe:animate-pulse" />
        <div className="h-8 w-56 rounded bg-surface-highlight motion-safe:animate-pulse" />
        <div className="h-4 w-96 max-w-full rounded bg-surface-highlight motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_SETTINGS_SUPPORT_SKELETON_ROWS.map((rowKey) => (
          <div key={`kpi-${rowKey}`} className="h-28 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-pulse" />
        ))}
      </div>
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-3">
        {ADMIN_SETTINGS_SUPPORT_SKELETON_ROWS.map((rowKey) => (
          <div key={rowKey} className="h-16 rounded-xl border border-border bg-surface-highlight motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
