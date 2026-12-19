'use client';

import {
  ADMIN_FINANCE_PAYMENTS_SKELETON_KPIS,
  ADMIN_FINANCE_PAYMENTS_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_finance/finance_payments/constants/admin_finance_payments.constants';
import { useTranslations } from 'next-intl';

export default function AdminFinancePaymentsLoading() {
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  return (
    <div
      className="w-full space-y-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label={t('LOADING_PAYMENTS')}
    >
      <div className="space-y-2">
        <div className="h-7 w-64 rounded-lg bg-skeleton-base" />
        <div className="h-4 w-96 max-w-full rounded bg-skeleton-base" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_FINANCE_PAYMENTS_SKELETON_KPIS.map((slot) => (
          <div key={slot} className="h-28 rounded-2xl border border-border bg-card p-5 space-y-3">
            <div className="h-4 w-24 rounded bg-skeleton-base" />
            <div className="h-8 w-20 rounded bg-skeleton-base" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="h-10 w-full rounded-xl bg-skeleton-base" />
        {ADMIN_FINANCE_PAYMENTS_SKELETON_ROWS.map((slot) => (
          <div key={slot} className="h-12 w-full rounded-lg bg-skeleton-base" />
        ))}
      </div>

      <span className="sr-only">{t('LOADING_PAYMENTS')}</span>
    </div>
  );
}
