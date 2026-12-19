// RESPONSIBILITY: Render the route loading skeleton for subscriptions_active_subscribers (zero cross-module imports).
// FLOW: App Router pending state -> loading.tsx -> SuperadminSubscriptionsActiveSubscribersListSkeleton.
'use client';

import SuperadminSubscriptionsActiveSubscribersListSkeleton from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersListSkeleton';

export default function ModuleLoading() {
  return <SuperadminSubscriptionsActiveSubscribersListSkeleton />;
}
