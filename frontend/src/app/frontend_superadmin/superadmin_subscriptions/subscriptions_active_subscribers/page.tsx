// RESPONSIBILITY: Adapt the canonical route for subscriptions_active_subscribers to its leaf-owned screen.
// FLOW: App Router -> page.tsx -> SuperadminSubscriptionsActiveSubscribersScreen.
import { Suspense } from 'react';
import SuperadminSubscriptionsActiveSubscribersListSkeleton from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersListSkeleton';
import SuperadminSubscriptionsActiveSubscribersScreen from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/components/SuperadminSubscriptionsActiveSubscribersScreen';

type SearchParams = Record<string, string | string[] | undefined>;
function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SuperadminSubscriptionsActiveSubscribersRoutePage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const query = searchParams ? await searchParams : {};
  const id = firstValue(query.id);
  return (
    <div className="min-w-0" data-feature-module="superadmin_subscriptions" data-feature-route="subscriptions_active_subscribers">
      <Suspense fallback={<SuperadminSubscriptionsActiveSubscribersListSkeleton />}>
        <SuperadminSubscriptionsActiveSubscribersScreen id={id} />
      </Suspense>
    </div>
  );
}
