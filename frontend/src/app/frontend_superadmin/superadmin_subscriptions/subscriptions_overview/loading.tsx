// RESPONSIBILITY: Render the route loading skeleton for superadmin_subscriptions/subscriptions_overview; zero cross-module imports.
// FLOW: App Router pending state -> loading.tsx -> SuperadminSubscriptionsOverviewListSkeleton -> route content when ready.
'use client';

import SuperadminSubscriptionsOverviewListSkeleton from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewListSkeleton';

/** Framework loading boundary delegates to the leaf-owned layout-matching skeleton component. */
export default function ModuleLoading() {
  return <SuperadminSubscriptionsOverviewListSkeleton />;
}
