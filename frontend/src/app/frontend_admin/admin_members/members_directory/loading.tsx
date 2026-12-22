import {
  ADMIN_MEMBERS_DIRECTORY_SKELETON_KPIS,
  ADMIN_MEMBERS_DIRECTORY_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_members/members_directory/constants/admin_members_directory.constants';
import { getTranslations } from 'next-intl/server';

export default async function FeatureLoading() {
  const t = await getTranslations('ADMIN_MEMBERS');
  return (
    <div
      className="w-full space-y-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label={t('LOADING_DIRECTORY')}
    >
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-lg bg-skeleton-base" />
        <div className="h-4 w-80 max-w-full rounded bg-skeleton-base" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_MEMBERS_DIRECTORY_SKELETON_KPIS.map((slot) => (
          <div key={slot} className="h-28 rounded-2xl border border-border bg-card p-5 space-y-3">
            <div className="h-4 w-24 rounded bg-skeleton-base" />
            <div className="h-8 w-20 rounded bg-skeleton-base" />
          </div>
        ))}
      </div>

      <div className="h-12 w-full rounded-2xl border border-border bg-card" />

      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="h-10 w-full rounded-xl bg-skeleton-base" />
        {ADMIN_MEMBERS_DIRECTORY_SKELETON_ROWS.map((slot) => (
          <div key={slot} className="h-12 w-full rounded-lg bg-skeleton-base" />
        ))}
      </div>
      <span className="sr-only">{t('LOADING_DIRECTORY')}</span>
    </div>
  );
}
