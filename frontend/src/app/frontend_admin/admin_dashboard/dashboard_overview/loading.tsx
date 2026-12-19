'use client';
// RESPONSIBILITY: Layout-matching structural skeleton loader for the dashboard_overview route segment.
import {
  ADMIN_DASHBOARD_KPI_SKELETON_KEYS,
  ADMIN_DASHBOARD_PULSE_SKELETON_KEYS,
  ADMIN_DASHBOARD_SKELETON_KEYS,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/admin_dashboard_overview.constants';
import { useTranslations } from 'next-intl';

export default function AdminDashboardOverviewLoading() {
  const t = useTranslations('ADMIN_DASHBOARD');
  return (
    <div
      className="w-full min-w-0 space-y-6"
      role="status"
      aria-busy="true"
      aria-label={t('LOADING_DASHBOARD')}
    >
      <span className="sr-only">{t('LOADING_DASHBOARD')}</span>

      <div className="min-h-36 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5" aria-hidden="true">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="h-9 w-56 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-11 w-36 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
        </div>
        <div className="pt-4 border-t border-border flex flex-wrap gap-2.5">
          <div className="h-11 w-36 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-11 w-32 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-11 w-40 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-11 w-36 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
        </div>
      </div>

      <div className="min-h-16 rounded-2xl border border-border bg-card p-4 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-3" aria-hidden="true">
        <div className="h-4 w-44 rounded bg-skeleton-base motion-safe:animate-pulse" />
        <div className="h-11 w-80 max-w-full rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5" aria-hidden="true">
        {ADMIN_DASHBOARD_KPI_SKELETON_KEYS.map((key) => (
          <div key={key} className="min-h-36 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-3">
            <div className="h-4 w-2/3 rounded bg-skeleton-base motion-safe:animate-pulse" />
            <div className="h-8 w-1/2 rounded bg-skeleton-base motion-safe:animate-pulse" />
            <div className="h-3 w-3/4 rounded bg-skeleton-base motion-safe:animate-pulse" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-hidden="true">
        {ADMIN_DASHBOARD_PULSE_SKELETON_KEYS.map((key) => (
          <div key={key} className="min-h-44 rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card space-y-3">
            <div className="h-10 w-10 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
            <div className="h-4 w-3/4 rounded bg-skeleton-base motion-safe:animate-pulse" />
            <div className="h-7 w-1/3 rounded bg-skeleton-base motion-safe:animate-pulse" />
            <div className="h-3 w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
          </div>
        ))}
      </div>

      <div className="min-h-64 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-3" aria-hidden="true">
        <div className="h-6 w-72 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
        {ADMIN_DASHBOARD_SKELETON_KEYS.map((key) => (
          <div key={key} className="h-12 w-full rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
