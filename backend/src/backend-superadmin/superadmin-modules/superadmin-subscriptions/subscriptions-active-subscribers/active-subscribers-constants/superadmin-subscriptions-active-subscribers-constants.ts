// RESPONSIBILITY: Route prefix, permission codes, limits and event names for subscriptions-active-subscribers.
// FLOW: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService | SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchRequestDto | SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService | SuperadminSubscriptionsActiveSubscribersFilterDto | +2 more -> superadmin-subscriptions-active-subscribers-constants.ts

export const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_MODULE =
  'superadmin-subscriptions-active-subscribers' as const;
export const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX =
  'superadmin/subscriptions/active-subscribers' as const;

export const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS = {
  VIEW: 'superadmin.subscriptions.active_subscribers.view',
  DISPATCH_WHATSAPP: 'superadmin.subscriptions.active_subscribers.whatsapp_dispatch',
} as const;

export const SUPERADMIN_ACTIVE_SUBSCRIBER_PAYMENT_STATUSES = [
  'Paid',
  'Due Soon',
  'Overdue',
] as const;

export const SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  MAX_BULK_RECIPIENTS: 200,
  MAX_MESSAGE_LENGTH: 1000,
} as const;
