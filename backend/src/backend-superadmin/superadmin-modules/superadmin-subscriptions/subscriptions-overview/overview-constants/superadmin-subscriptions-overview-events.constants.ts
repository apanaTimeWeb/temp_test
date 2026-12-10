// RESPONSIBILITY: Route prefix, permission codes, limits and event names for subscriptions-overview.
// FLOW: SuperadminSubscriptionsOverviewSubscriptionActionService | SuperadminSubscriptionsOverviewSubscriptionCreateService | SuperadminSubscriptionsOverviewSubscriptionUpdateService -> superadmin-subscriptions-overview-events.constants.ts

export const SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS = {
  SUBSCRIPTION_CREATED: 'SUBSCRIPTIONS.SUBSCRIPTION.CREATED',
  SUBSCRIPTION_UPDATED: 'SUBSCRIPTIONS.SUBSCRIPTION.UPDATED',
  SUBSCRIPTION_ACTION_APPLIED: 'SUBSCRIPTIONS.SUBSCRIPTION.ACTION_APPLIED',
  SUBSCRIPTION_RENEWED: 'SUBSCRIPTIONS.SUBSCRIPTION.RENEWED',
  SUBSCRIPTION_SUSPENDED: 'SUBSCRIPTIONS.SUBSCRIPTION.SUSPENDED',
  SUBSCRIPTION_CANCELLED: 'SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED',
} as const;

export type SuperadminSubscriptionsOverviewEventName =
  (typeof SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS)[keyof typeof SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_EVENTS];
