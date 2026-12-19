// RESPONSIBILITY: Thin route adapter for subscriptions_overview; delegates rendering to PageClient.
// FLOW: canonical route props -> SuperadminSubscriptionsOverviewScreen -> SuperadminSubscriptionsOverviewPageClient.
import SuperadminSubscriptionsOverviewPageClient from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewPageClient';

export interface SuperadminSubscriptionsOverviewScreenProps {
  id?: string;
  view?: string;
}

/**
 * Composes the subscriptions overview screen from its leaf-owned presentation and interaction components.
 */
export default function SuperadminSubscriptionsOverviewScreen({ id, view }: SuperadminSubscriptionsOverviewScreenProps) {
  return <SuperadminSubscriptionsOverviewPageClient initialSubscriptionId={id} workflowView={view} />;
}
