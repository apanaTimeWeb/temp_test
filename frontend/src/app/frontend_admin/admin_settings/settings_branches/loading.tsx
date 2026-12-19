'use client';

import { ADMIN_SETTINGS_BRANCHES_SKELETON_ROWS } from '@/app/frontend_admin/admin_settings/settings_branches/constants/admin_settings_branches.constants';
import { useTranslations } from 'next-intl';

export default function Loading() {
  const t = useTranslations('ADMIN_BRANCHES');
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={t('LOADING')}
      className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8"
    >
      <span className="sr-only">{t('LOADING')}</span>
      <div className="h-28 rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="h-5 w-32 rounded-full bg-surface-highlight motion-safe:animate-pulse" />
        <div className="mt-3 h-7 w-56 rounded bg-surface-highlight motion-safe:animate-pulse" />
        <div className="mt-2 h-4 w-80 max-w-full rounded bg-surface-highlight motion-safe:animate-pulse" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <div className="border-b border-border p-5">
          <div className="h-6 w-48 rounded bg-surface-highlight motion-safe:animate-pulse" />
        </div>
        <div className="border-b border-border bg-surface-highlight p-4">
          <div className="h-11 w-full max-w-md rounded-lg bg-card motion-safe:animate-pulse" />
        </div>
        <div className="divide-y divide-border p-4">
          {ADMIN_SETTINGS_BRANCHES_SKELETON_ROWS.map((rowKey) => (
            <div key={rowKey} className="flex items-center justify-between gap-4 py-4">
              <div className="h-4 w-40 rounded bg-surface-highlight motion-safe:animate-pulse" />
              <div className="h-4 w-32 rounded bg-surface-highlight motion-safe:animate-pulse" />
              <div className="hidden h-4 w-48 rounded bg-surface-highlight motion-safe:animate-pulse sm:block" />
              <div className="h-9 w-24 rounded-lg bg-surface-highlight motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
