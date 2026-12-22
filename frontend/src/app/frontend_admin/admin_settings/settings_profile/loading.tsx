'use client';

import { ADMIN_SETTINGS_PROFILE_SKELETON_ROWS } from '@/app/frontend_admin/admin_settings/settings_profile/constants/admin_settings_profile.constants';
import { useTranslations } from 'next-intl';

export default function Loading() {
  const t = useTranslations('ADMIN_PROFILE');
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={t('ROUTE_LOADING')}
      className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8"
    >
      <span className="sr-only">{t('ROUTE_LOADING')}</span>
      <div className="h-28 rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="h-5 w-40 rounded-full bg-surface-highlight motion-safe:animate-pulse" />
        <div className="mt-3 h-7 w-56 rounded bg-surface-highlight motion-safe:animate-pulse" />
        <div className="mt-2 h-4 w-80 max-w-full rounded bg-surface-highlight motion-safe:animate-pulse" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <div className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-card">
          {ADMIN_SETTINGS_PROFILE_SKELETON_ROWS.map((rowKey) => (
            <div key={rowKey} className="h-11 rounded-xl bg-surface-highlight motion-safe:animate-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-2xl border border-border bg-card p-6 shadow-card">
          <div className="h-6 w-48 rounded bg-surface-highlight motion-safe:animate-pulse" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="h-20 rounded-xl bg-surface-highlight motion-safe:animate-pulse" />
            <div className="h-20 rounded-xl bg-surface-highlight motion-safe:animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
