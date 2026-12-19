'use client';

import {
  ADMIN_ASSETS_REGISTER_SKELETON_KPIS,
  ADMIN_ASSETS_REGISTER_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_assets/assets_register/constants/admin_assets_register.constants';
import { useTranslations } from 'next-intl';

export default function FeatureLoading() {
  const t = useTranslations('ADMIN_ASSETS_REGISTER');
  return (
    <div role="status" aria-busy="true" className="space-y-6">
      <span className="sr-only">{t('LOADING_ARIA')}</span>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="h-6 w-40 rounded-full bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-8 w-64 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-4 w-80 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
        </div>
        <div className="h-11 w-40 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_ASSETS_REGISTER_SKELETON_KPIS.map((id) => (
          <div key={id} className="h-28 rounded-2xl border border-border bg-card p-5">
            <div className="h-4 w-28 rounded bg-skeleton-base motion-safe:animate-pulse" />
            <div className="mt-4 h-7 w-24 rounded bg-skeleton-base motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        {ADMIN_ASSETS_REGISTER_SKELETON_ROWS.map((id) => (
          <div key={id} className="h-11 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
