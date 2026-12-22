'use client';

import { ADMIN_SETTINGS_SECURITY_SKELETON_ROWS } from '@/app/frontend_admin/admin_settings/settings_security/constants/admin_settings_security.constants';
import { useTranslations } from 'next-intl';

export default function Loading() {
  const t = useTranslations('ADMIN_NAVIGATION');
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={t('LOADING_PAGE')}
      className="mx-auto w-full max-w-7xl space-y-4 p-4 sm:p-6"
    >
      <span className="sr-only">{t('LOADING_PAGE')}</span>
      <div className="space-y-2">
        <div className="h-8 w-56 rounded bg-surface-highlight motion-safe:animate-pulse" />
        <div className="h-4 w-96 max-w-full rounded bg-surface-highlight motion-safe:animate-pulse" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <div className="admin-card space-y-2 p-3">
          {ADMIN_SETTINGS_SECURITY_SKELETON_ROWS.map((rowKey) => (
            <div key={rowKey} className="h-11 rounded-lg bg-surface-highlight motion-safe:animate-pulse" />
          ))}
        </div>
        <div className="admin-card space-y-3 p-6">
          <div className="h-6 w-48 rounded bg-surface-highlight motion-safe:animate-pulse" />
          {ADMIN_SETTINGS_SECURITY_SKELETON_ROWS.map((rowKey) => (
            <div key={`panel-${rowKey}`} className="h-16 rounded-lg border border-border bg-surface-highlight motion-safe:animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
