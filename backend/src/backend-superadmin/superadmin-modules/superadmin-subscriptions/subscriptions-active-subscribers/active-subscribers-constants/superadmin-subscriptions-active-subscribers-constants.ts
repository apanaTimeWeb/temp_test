// RESPONSIBILITY: Route prefix, permission codes, limits and canonical Rule 50 event names for subscriptions-active-subscribers.
// FLOW: Controllers | Services | DTOs | Repository -> superadmin-subscriptions-active-subscribers-constants.ts

export const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_MODULE =
  'superadmin-subscriptions-active-subscribers' as const;
export const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX =
  'superadmin/subscriptions/active-subscribers' as const;

export const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS = {
  VIEW: 'superadmin.subscriptions.active_subscribers.view',
  DISPATCH_WHATSAPP: 'superadmin.subscriptions.active_subscribers.whatsapp_dispatch',
} as const;

export const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_EVENTS = {
  WHATSAPP_DISPATCHED: 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBER.WHATSAPP_DISPATCHED',
} as const;

export const SUPERADMIN_ACTIVE_SUBSCRIBER_PAYMENT_STATUSES = [
  'Paid',
  'Due Soon',
  'Overdue',
] as const;

export const SUPERADMIN_ACTIVE_SUBSCRIBERS_DUE_SOON_DB_STATUSES = [
  'TRIAL',
  'DUE SOON',
  'GRACE_PERIOD',
  'GRACE PERIOD',
] as const;

export const SUPERADMIN_ACTIVE_SUBSCRIBERS_OVERDUE_DB_STATUSES = [
  'PAST_DUE',
  'PAST DUE',
  'OVERDUE',
  'SUSPENDED',
  'CANCELLED',
  'EXPIRED',
] as const;

export const SUPERADMIN_ACTIVE_SUBSCRIBERS_YEARLY_DB_CYCLES = [
  'YEARLY',
  'ANNUAL',
] as const;

export const SUPERADMIN_ACTIVE_SUBSCRIBERS_LIMITS = {
  DEFAULT_PAGE: 1,
  MAX_PAGE: 10000,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  MAX_BULK_RECIPIENTS: 200,
  MAX_MESSAGE_LENGTH: 1000,
  MAX_SEARCH_LENGTH: 120,
  MAX_PLAN_LENGTH: 80,
  MAX_TEMPLATE_KEY_LENGTH: 80,
} as const;
