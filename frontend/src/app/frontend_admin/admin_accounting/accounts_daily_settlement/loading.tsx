'use client';

import {
  ADMIN_ACCOUNTS_DAILY_SETTLEMENT_SKELETON_KPIS,
  ADMIN_ACCOUNTS_DAILY_SETTLEMENT_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/constants/admin_accounts_daily_settlement.constants';
import { useTranslations } from 'next-intl';

export default function FeatureLoading() {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');
  return (
    <div
      className="space-y-6 pb-10"
      role="status"
      aria-busy="true"
      aria-label={t('TITLE')}
    >
      <span className="sr-only">{t('TITLE')}</span>
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
        <div className="h-4 w-96 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {ADMIN_ACCOUNTS_DAILY_SETTLEMENT_SKELETON_KPIS.map((id) => (
          <div
            key={id}
            className="min-h-28 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
          />
        ))}
      </div>
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        {ADMIN_ACCOUNTS_DAILY_SETTLEMENT_SKELETON_ROWS.map((id) => (
          <div
            key={id}
            className="h-10 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}
