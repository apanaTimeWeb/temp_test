'use client';

import {
  ADMIN_SHIFTS_MANAGEMENT_SKELETON_CARDS,
  ADMIN_SHIFTS_MANAGEMENT_SKELETON_KPIS,
} from '@/app/frontend_admin/admin_shifts/shifts_management/constants/admin_shifts_management.constants';
import { useTranslations } from 'next-intl';

export default function AdminShiftsManagementLoading() {
  const t = useTranslations('ADMIN_SHIFTS');
  return (
    <div
      className="w-full space-y-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label={t('loadingShifts')}
    >
      <div className="space-y-2">
        <div className="h-7 w-64 rounded-lg bg-skeleton-base" />
        <div className="h-4 w-96 max-w-full rounded bg-skeleton-base" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_SHIFTS_MANAGEMENT_SKELETON_KPIS.map((slot) => (
          <div key={slot} className="h-28 rounded-2xl border border-border bg-card p-5 space-y-3">
            <div className="h-4 w-24 rounded bg-skeleton-base" />
            <div className="h-8 w-20 rounded bg-skeleton-base" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ADMIN_SHIFTS_MANAGEMENT_SKELETON_CARDS.map((slot) => (
          <div key={slot} className="h-48 rounded-xl border border-border bg-card p-4" />
        ))}
      </div>

      <span className="sr-only">{t('loadingShifts')}</span>
    </div>
  );
}
