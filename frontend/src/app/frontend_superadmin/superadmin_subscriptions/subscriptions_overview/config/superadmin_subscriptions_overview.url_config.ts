// RESPONSIBILITY: Define canonical route/configuration constants for subscriptions overview; it does not perform navigation or network I/O itself.
// FLOW: Feature/navigation caller -> superadmin_subscriptions/subscriptions_overview/config/superadmin_subscriptions_overview.url_config.ts -> typed constants -> owning route or API caller.
/** Public route contract copied from the domain URL map; no backend endpoints are added. */
const SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_URLS = {
  PAGE: "/superadmin/superadmin_subscriptions/subscriptions_overview",
  SCREEN: "/superadmin/superadmin_subscriptions/subscriptions_overview",
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
} as const;

const CANONICAL_OWNER_ROUTE = '/superadmin/superadmin_subscriptions/subscriptions_overview';

const SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_WORKFLOW_URLS = {
  member_auto_suspend_policy: `${CANONICAL_OWNER_ROUTE}?view=member_auto_suspend_policy`,
  member_renewals: `${CANONICAL_OWNER_ROUTE}?view=member_renewals`,
  member_subscriptions: `${CANONICAL_OWNER_ROUTE}?view=member_subscriptions`,
} as const;

/** Canonical route contract; every value is retained from a pre-existing verified route constant. */
export const SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTES = {
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_URLS: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_URLS,
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_WORKFLOW_URLS: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_WORKFLOW_URLS,
} as const;

/** Verified backend API endpoints for `SuperadminSubscriptionsOverviewQueryController` & `CommandController`. */
export const SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API = {
  list: '/api/v1/superadmin/subscriptions/overview',
  summary: '/api/v1/superadmin/subscriptions/overview/summary',
  detail: (subscriptionId: string) => `/api/v1/superadmin/subscriptions/overview/${subscriptionId}`,
  history: (subscriptionId: string) => `/api/v1/superadmin/subscriptions/overview/${subscriptionId}/history`,
  create: '/api/v1/superadmin/subscriptions/overview',
  update: (subscriptionId: string) => `/api/v1/superadmin/subscriptions/overview/${subscriptionId}`,
  actions: '/api/v1/superadmin/subscriptions/overview/actions',
  plansCatalog: '/api/v1/superadmin/subscriptions/overview/plans',
  validatePromotion: (code: string, amount?: number) => {
    const qs = new URLSearchParams({ code: code.trim().toUpperCase() });
    if (typeof amount === 'number' && Number.isFinite(amount)) {
      qs.set('amount', String(Math.max(0, Math.round(amount * 100) / 100)));
    }
    return `/api/v1/superadmin/subscriptions/overview/promotions/validate?${qs.toString()}`;
  },
} as const;

/** Leaf-local navigation route map copied verbatim from this page client. Route values are source-observed and must not imply backend behavior. */
export const SUPERADMIN_NAVIGATION_ROUTES = {
  plans_pricing_catalog: '/superadmin/superadmin_plans/plans_pricing_catalog',
  subscriptions_active_subscribers: '/superadmin/superadmin_subscriptions/subscriptions_active_subscribers',
} as const;
