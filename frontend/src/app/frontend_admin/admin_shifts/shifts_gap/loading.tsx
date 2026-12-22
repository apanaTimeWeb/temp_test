'use client';

import {
  ADMIN_SHIFTS_GAP_SKELETON_CARDS,
  ADMIN_SHIFTS_GAP_SKELETON_KPIS,
} from '@/app/frontend_admin/admin_shifts/shifts_gap/constants/admin_shifts_gap.constants';
import { useTranslations } from 'next-intl';

export default function AdminShiftsGapLoading() {
  const t = useTranslations('ADMIN_SHIFTS');
  return (
    <div
      className="w-full space-y-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label={t('loadingGapAnalytics')}
    >
      <div className="space-y-2">
        <div className="h-7 w-64 rounded-lg bg-skeleton-base" />
        <div className="h-4 w-96 max-w-full rounded bg-skeleton-base" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
        {ADMIN_SHIFTS_GAP_SKELETON_KPIS.map((slot) => (
          <div key={slot} className="h-28 rounded-2xl border border-border bg-card p-5 space-y-3">
            <div className="h-4 w-24 rounded bg-skeleton-base" />
            <div className="h-8 w-20 rounded bg-skeleton-base" />
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {ADMIN_SHIFTS_GAP_SKELETON_CARDS.map((slot) => (
          <div key={slot} className="h-44 rounded-2xl border border-border bg-card p-5" />
        ))}
      </div>

      <span className="sr-only">{t('loadingGapAnalytics')}</span>
    </div>
  );
}
