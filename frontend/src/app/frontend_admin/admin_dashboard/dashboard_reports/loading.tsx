'use client';
// RESPONSIBILITY: Layout-matching structural skeleton loader for the dashboard_reports route segment.
import {
  ADMIN_DASHBOARD_REPORTS_CHART_SLOTS,
  ADMIN_DASHBOARD_REPORTS_SKELETON_SLOTS,
  ADMIN_DASHBOARD_REPORTS_TABLE_SLOTS,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/constants/admin_dashboard_reports.constants';
import { useTranslations } from 'next-intl';

export default function AdminDashboardReportsLoading() {
  const t = useTranslations('ADMIN_REPORTS');
  return (
    <div className="w-full min-w-0 space-y-6" role="status" aria-busy="true" aria-label={t('LOADING_DASHBOARD')}>
      <span className="sr-only">{t('LOADING_DASHBOARD')}</span>
      <div className="min-h-36 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-5" aria-hidden="true">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-8 w-56 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
            <div className="h-4 w-72 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
          </div>
          <div className="flex gap-2.5">
            <div className="h-11 w-32 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
            <div className="h-11 w-36 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
          </div>
        </div>
        <div className="pt-4 border-t border-border">
          <div className="h-11 w-80 max-w-full rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
        {ADMIN_DASHBOARD_REPORTS_SKELETON_SLOTS.map((slot) => (
          <div key={slot} className="min-h-36 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2" aria-hidden="true">
        {ADMIN_DASHBOARD_REPORTS_CHART_SLOTS.map((slot) => (
          <div key={slot} className="min-h-72 rounded-2xl border border-border bg-card p-6 shadow-card">
            <div className="h-5 w-48 rounded bg-skeleton-base motion-safe:animate-pulse mb-4" />
            <div className="h-56 w-full rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
          </div>
        ))}
      </div>

      <div className="min-h-64 rounded-2xl border border-border bg-card p-6 shadow-card space-y-3" aria-hidden="true">
        <div className="h-6 w-56 rounded bg-skeleton-base motion-safe:animate-pulse" />
        {ADMIN_DASHBOARD_REPORTS_TABLE_SLOTS.map((slot) => (
          <div key={slot} className="h-12 w-full rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
