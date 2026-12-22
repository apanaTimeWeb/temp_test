import {
  ADMIN_MEMBERS_PLANS_SKELETON_CARDS,
  ADMIN_MEMBERS_PLANS_SKELETON_KPIS,
} from '@/app/frontend_admin/admin_members/members_plans/constants/admin_members_plans.constants';
import { getTranslations } from 'next-intl/server';

export default async function FeatureLoading() {
  const t = await getTranslations('ADMIN_PLANS');
  return (
    <div
      className="w-full space-y-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label={t('LOADING')}
    >
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-lg bg-skeleton-base" />
        <div className="h-4 w-80 max-w-full rounded bg-skeleton-base" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_MEMBERS_PLANS_SKELETON_KPIS.map((slot) => (
          <div key={slot} className="h-28 rounded-2xl border border-border bg-card p-5 space-y-3">
            <div className="h-4 w-24 rounded bg-skeleton-base" />
            <div className="h-8 w-20 rounded bg-skeleton-base" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ADMIN_MEMBERS_PLANS_SKELETON_CARDS.map((slot) => (
          <div key={slot} className="h-56 rounded-2xl border border-border bg-card p-5 space-y-3">
            <div className="h-5 w-32 rounded bg-skeleton-base" />
            <div className="h-8 w-24 rounded bg-skeleton-base" />
            <div className="h-4 w-full rounded bg-skeleton-base" />
            <div className="h-4 w-3/4 rounded bg-skeleton-base" />
          </div>
        ))}
      </div>
      <span className="sr-only">{t('LOADING')}</span>
    </div>
  );
}
