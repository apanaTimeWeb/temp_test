// RESPONSIBILITY: Render the route loading skeleton for superadmin_plans/plans_promotions (leaf-local, zero cross-imports).
// FLOW: App Router pending state -> loading.tsx -> SuperadminPlansPromotionsListSkeleton -> route content when ready.
import SuperadminPlansPromotionsListSkeleton from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsListSkeleton';

export default function ModuleLoading() {
  return <SuperadminPlansPromotionsListSkeleton />;
}
