'use client';

import {
  ADMIN_FINANCE_SECURITY_DEPOSITS_SKELETON_KPIS,
  ADMIN_FINANCE_SECURITY_DEPOSITS_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/constants/admin_finance_security_deposits.constants';
import { useTranslations } from 'next-intl';

export default function FeatureLoading() {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');
  return (
    <div
      className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto"
      role="status"
      aria-busy="true"
      aria-label={t('LOADING_LABEL')}
    >
      <span className="sr-only">{t('LOADING_LABEL')}</span>
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
        <div className="h-4 w-96 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {ADMIN_FINANCE_SECURITY_DEPOSITS_SKELETON_KPIS.map((id) => (
          <div
            key={id}
            className="min-h-32 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
          />
        ))}
      </div>
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        {ADMIN_FINANCE_SECURITY_DEPOSITS_SKELETON_ROWS.map((id) => (
          <div
            key={id}
            className="h-10 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}
