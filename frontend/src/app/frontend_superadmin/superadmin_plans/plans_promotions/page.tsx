// RESPONSIBILITY: Adapt the canonical route for plans_promotions to its leaf-owned screen.
// FLOW: App Router -> superadmin_plans/plans_promotions/page.tsx -> owning feature screen.
import { Suspense } from 'react';
import SuperadminPlansPromotionsListSkeleton from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsListSkeleton';
import SuperadminPlansPromotionsScreen from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsScreen.tsx';

type SearchParams = Record<string, string | string[] | undefined>;
function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SuperadminBillingPromoCodesRoutePage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const query = searchParams ? await searchParams : {};
  const id = firstValue(query.id);
  return (
    <div className="min-w-0" data-feature-module="superadmin_plans" data-feature-route="plans_promotions">
      <Suspense fallback={<SuperadminPlansPromotionsListSkeleton />}>
        <SuperadminPlansPromotionsScreen id={id} />
      </Suspense>
    </div>
  );
}
