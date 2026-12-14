import { ManagerFinanceSubscriptionsLoadingState } from '@/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_empty_states/ManagerFinanceSubscriptionsLoadingState';

/** Feature-owned loading boundary for asynchronous page transitions. */
export default function ManagerFeatureLoading() {
  return <ManagerFinanceSubscriptionsLoadingState />;
}
