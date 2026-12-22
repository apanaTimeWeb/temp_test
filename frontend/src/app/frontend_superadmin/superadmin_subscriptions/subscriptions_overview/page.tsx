// RESPONSIBILITY: Resolve the canonical subscriptions_overview route.
// FLOW: Canonical URL -> SuperadminSubscriptionsOverviewScreen.
import { Suspense } from 'react';
import SuperadminSubscriptionsOverviewListSkeleton from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewListSkeleton';
import SuperadminSubscriptionsOverviewScreen from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewScreen';

type SearchParams = Record<string, string | string[] | undefined>;
function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SubscriptionsOverviewRoutePage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const query = searchParams ? await searchParams : {};
  const id = firstValue(query.id);
  const view = firstValue(query.view);
  const fallback = <SuperadminSubscriptionsOverviewListSkeleton />;

  // Canonical workflow views dispatch into the unified overview screen with view parameter.
  if (
    view === 'member_auto_suspend_policy' ||
    view === 'member_renewals' ||
    view === 'member_subscriptions'
  ) {
    return (
      <div className="min-w-0" data-feature-module="superadmin_subscriptions" data-feature-route="subscriptions_overview" data-workflow-view={view}>
        <Suspense fallback={fallback}>
          <SuperadminSubscriptionsOverviewScreen id={id} view={view} />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-w-0" data-feature-module="superadmin_subscriptions" data-feature-route="subscriptions_overview">
      <Suspense fallback={fallback}>
        <SuperadminSubscriptionsOverviewScreen id={id} />
      </Suspense>
    </div>
  );
}
