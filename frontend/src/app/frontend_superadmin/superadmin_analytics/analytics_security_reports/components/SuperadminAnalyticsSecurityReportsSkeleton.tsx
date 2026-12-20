// RESPONSIBILITY: Leaf-local route loading skeleton matching the analytics_security_reports layout.
// FLOW: App Router pending state -> loading.tsx -> SuperadminAnalyticsSecurityReportsSkeleton

'use client';

import { useTranslations } from 'next-intl';

export function SuperadminAnalyticsSecurityReportsSkeleton() {
  const t = useTranslations('SUPERADMIN_ANALYTICS_SECURITY_REPORTS');
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={t('LOADING_LABEL')}
      className="space-y-6 w-full max-w-full min-w-0 motion-safe:animate-pulse"
    >
      <span className="sr-only">{t('LOADING_LABEL')}</span>
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-7 h-28" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={`kpi-skel-${idx}`} className="rounded-2xl border border-border bg-card h-28" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card h-64" />
        <div className="rounded-2xl border border-border bg-card h-64" />
      </div>
      <div className="rounded-2xl border border-border bg-card h-32" />
      <div className="rounded-2xl border border-border bg-card h-72" />
    </div>
  );
}
