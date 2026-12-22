// RESPONSIBILITY: Adapt the canonical route for plans pricing catalog to its leaf-owned screen.
// FLOW: App Router -> superadmin_plans/plans_pricing_catalog/page.tsx -> owning feature screen.
import { Suspense } from 'react';
import SuperadminPlansPricingCatalogListSkeleton from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogListSkeleton';
import SuperadminPlansPricingCatalogScreen from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogScreen.tsx';

type SearchParams = Record<string, string | string[] | undefined>;
function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SuperadminSubscriptionsPricingPlansRoutePage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const query = searchParams ? await searchParams : {};
  const id = firstValue(query.id);
  return (
    <div className="min-w-0" data-feature-module="superadmin_plans" data-feature-route="plans_pricing_catalog">
      <Suspense fallback={<SuperadminPlansPricingCatalogListSkeleton />}>
        <SuperadminPlansPricingCatalogScreen id={id} />
      </Suspense>
    </div>
  );
}
