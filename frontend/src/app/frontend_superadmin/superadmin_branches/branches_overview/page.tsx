import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import SuperadminBranchesOverviewScreen from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewScreen';

export default async function SuperadminBranchesOverviewPage() {
  const t = await getTranslations('SUPERADMIN_BRANCHES.OVERVIEW');
  return (
    <div className="w-full max-w-full min-w-0" data-feature-module="superadmin_branches" data-feature-route="branches_overview">
      <Suspense fallback={<div className="rounded-xl border border-border bg-card p-6 text-text-secondary">{t('LOADING')}</div>}>
        <SuperadminBranchesOverviewScreen />
      </Suspense>
    </div>
  );
}
