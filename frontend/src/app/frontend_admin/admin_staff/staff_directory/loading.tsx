'use client';
// RESPONSIBILITY: Structural loading skeleton matching staff directory KPI, nav tabs, and table layout.

import {
  ADMIN_STAFF_DIRECTORY_SKELETON_KPIS,
  ADMIN_STAFF_DIRECTORY_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_staff/staff_directory/constants/admin_staff_directory.constants';
import { useTranslations } from 'next-intl';

export default function FeatureLoading() {
  const t = useTranslations('ADMIN_NAVIGATION');
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={t('LOADING_PAGE')}
      className="min-w-0 space-y-6 p-1"
    >
      <span className="sr-only">{t('LOADING_PAGE')}</span>
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
        <div className="h-4 w-80 max-w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_STAFF_DIRECTORY_SKELETON_KPIS.map((id) => (
          <div key={id} className="h-24 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
        ))}
      </div>
      <div className="h-14 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
      <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
        {ADMIN_STAFF_DIRECTORY_SKELETON_ROWS.map((id) => (
          <div key={id} className="h-12 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
