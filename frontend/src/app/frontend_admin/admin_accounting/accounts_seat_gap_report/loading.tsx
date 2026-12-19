'use client';

import {
  ADMIN_ACCOUNTS_SEAT_GAP_REPORT_SKELETON_KPIS,
  ADMIN_ACCOUNTS_SEAT_GAP_REPORT_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/constants/admin_accounts_seat_gap_report.constants';
import { useTranslations } from 'next-intl';

export default function FeatureLoading() {
  const t = useTranslations('ADMIN_ACCOUNTING.SEAT_GAP');
  return (
    <div role="status" aria-busy="true" className="space-y-6">
      <span className="sr-only">{t('LOADING_ARIA')}</span>
      <div className="space-y-2">
        <div className="h-6 w-40 rounded-full bg-skeleton-base motion-safe:animate-pulse" />
        <div className="h-8 w-64 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
        <div className="h-4 w-80 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
      </div>
      <div className="h-14 w-full rounded-xl border border-border bg-card motion-safe:animate-pulse" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
        {ADMIN_ACCOUNTS_SEAT_GAP_REPORT_SKELETON_KPIS.map((id) => (
          <div key={id} className="h-32 rounded-2xl border border-border bg-card p-6">
            <div className="h-4 w-28 rounded bg-skeleton-base motion-safe:animate-pulse" />
            <div className="mt-5 h-8 w-24 rounded bg-skeleton-base motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <div className="space-y-3 rounded-xl border border-border bg-card p-6">
        {ADMIN_ACCOUNTS_SEAT_GAP_REPORT_SKELETON_ROWS.map((id) => (
          <div key={id} className="h-10 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
