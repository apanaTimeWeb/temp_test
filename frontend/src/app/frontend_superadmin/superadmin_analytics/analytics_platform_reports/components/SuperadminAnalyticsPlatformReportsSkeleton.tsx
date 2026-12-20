// RESPONSIBILITY: Leaf-local accessible loading skeleton for analytics_platform_reports.
// FLOW: loading.tsx -> SuperadminAnalyticsPlatformReportsSkeleton -> shimmer placeholders

'use client';

import { useTranslations } from 'next-intl';

const KPI_KEYS = ['a', 'b', 'c', 'd', 'e', 'f'] as const;
const ROW_KEYS = ['r1', 'r2', 'r3', 'r4', 'r5'] as const;

export default function SuperadminAnalyticsPlatformReportsSkeleton() {
  const t = useTranslations('SUPERADMIN_ANALYTICS_PLATFORM_REPORTS');
  return (
    <section
      className="space-y-6 w-full min-w-0"
      role="status"
      aria-busy="true"
      aria-label={t('LOADING_LABEL')}
      data-testid="superadmin-analytics-platform-reports-skeleton"
    >
      <span className="sr-only">{t('LOADING_LABEL')}</span>
      <div className="h-28 rounded-2xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" aria-hidden="true" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5" aria-hidden="true">
        {KPI_KEYS.map((k) => (
          <div key={k} className="h-28 rounded-2xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
        ))}
      </div>
      <div className="h-64 rounded-2xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" aria-hidden="true" />
      <div className="space-y-2.5" aria-hidden="true">
        {ROW_KEYS.map((k) => (
          <div key={k} className="h-12 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
        ))}
      </div>
    </section>
  );
}
