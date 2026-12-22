'use client';

import {
  ADMIN_LOCKERS_MATRIX_SKELETON_KPIS,
  ADMIN_LOCKERS_MATRIX_SKELETON_LOCKERS,
} from '@/app/frontend_admin/admin_lockers/lockers_matrix/constants/admin_lockers_matrix.constants';
import { useTranslations } from 'next-intl';

export default function AdminLockersMatrixLoading() {
  const t = useTranslations('ADMIN_LOCKERS');
  return (
    <div
      className="w-full space-y-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label={t('loadingLockerMatrix')}
    >
      <div className="space-y-2">
        <div className="h-7 w-64 rounded-lg bg-skeleton-base" />
        <div className="h-4 w-96 max-w-full rounded bg-skeleton-base" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_LOCKERS_MATRIX_SKELETON_KPIS.map((slot) => (
          <div key={slot} className="h-28 rounded-2xl border border-border bg-card p-5 space-y-3">
            <div className="h-4 w-24 rounded bg-skeleton-base" />
            <div className="h-8 w-20 rounded bg-skeleton-base" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="h-10 w-full rounded-xl bg-skeleton-base" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {ADMIN_LOCKERS_MATRIX_SKELETON_LOCKERS.map((slot) => (
            <div key={slot} className="h-24 rounded-xl border border-border bg-skeleton-base" />
          ))}
        </div>
      </div>

      <span className="sr-only">{t('loadingLockerMatrix')}</span>
    </div>
  );
}
