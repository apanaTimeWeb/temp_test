// RESPONSIBILITY: Render the route loading skeleton for superadmin_plans/plans_pricing_catalog (leaf-local, zero cross-imports).
// FLOW: App Router pending state -> loading.tsx -> SuperadminPlansPricingCatalogListSkeleton -> route content when ready.
import SuperadminPlansPricingCatalogListSkeleton from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogListSkeleton';

export default function ModuleLoading() {
  return <SuperadminPlansPricingCatalogListSkeleton />;
}
