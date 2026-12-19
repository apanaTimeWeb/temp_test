// RESPONSIBILITY: Define canonical route/configuration constants for subscriptions active subscribers; it does not perform navigation or network I/O itself.
// FLOW: Feature/navigation caller -> superadmin_subscriptions/subscriptions_active_subscribers/config/superadmin_subscriptions_active_subscribers.url_config.ts -> typed constants -> owning route or API caller.
/** Public route contract for the Active Subscribers autonomous workflow; no API contract is inferred. */
const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_URLS = {
  PAGE: '/superadmin/superadmin_subscriptions/subscriptions_active_subscribers',
  SCREEN: '/superadmin/superadmin_subscriptions/subscriptions_active_subscribers',
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
} as const;


/** Canonical route contract; every value is retained from a pre-existing verified route constant. */
export const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTES = {
  SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_URLS: SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_URLS
} as const;

/** Verified backend API endpoints for `SuperadminSubscriptionsActiveSubscribersQueryController`. */
export const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API = {
  list: '/api/v1/superadmin/subscriptions/active-subscribers',
  whatsappDispatch: '/api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch',
} as const;
