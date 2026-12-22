'use client';

import {
  ADMIN_ACCOUNTS_FINANCIAL_REPORTS_SKELETON_KPIS,
  ADMIN_ACCOUNTS_FINANCIAL_REPORTS_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/constants/admin_accounts_financial_reports.constants';
import { useTranslations } from 'next-intl';

export default function FeatureLoading() {
  const t = useTranslations('ADMIN_ACCOUNTING.FINANCIAL_REPORTS');
  return (
    <div role="status" aria-busy="true" className="space-y-6">
      <span className="sr-only">{t('LOADING_ARIA')}</span>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="h-6 w-40 rounded-full bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-8 w-64 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-4 w-80 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
        </div>
        <div className="h-11 w-72 max-w-full rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
        {ADMIN_ACCOUNTS_FINANCIAL_REPORTS_SKELETON_KPIS.map((id) => (
          <div key={id} className="h-32 rounded-2xl border border-border bg-card p-6">
            <div className="h-4 w-28 rounded bg-skeleton-base motion-safe:animate-pulse" />
            <div className="mt-5 h-8 w-36 rounded bg-skeleton-base motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <div className="space-y-4 rounded-xl border border-border bg-card p-6">
        <div className="h-4 w-48 rounded bg-skeleton-base motion-safe:animate-pulse" />
        {ADMIN_ACCOUNTS_FINANCIAL_REPORTS_SKELETON_ROWS.map((id) => (
          <div key={id} className="h-10 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
