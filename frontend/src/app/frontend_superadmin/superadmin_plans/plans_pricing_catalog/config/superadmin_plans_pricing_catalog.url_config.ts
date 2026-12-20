// RESPONSIBILITY: Define canonical route and 1:1 paired backend API constants for plans_pricing_catalog (Rule 11: strictly 2 exports).
// FLOW: Feature caller -> superadmin_plans_pricing_catalog.url_config.ts -> typed constants -> owning route or API caller.

const SUPERADMIN_SUBSCRIPTIONS_PRICING_PLANS_URLS = {
  PAGE: '/superadmin/superadmin_plans/plans_pricing_catalog',
  SCREEN: '/superadmin/superadmin_plans/plans_pricing_catalog',
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
} as const;

export const SUPERADMIN_PLANS_PRICING_CATALOG_ROUTES = {
  SUPERADMIN_SUBSCRIPTIONS_PRICING_PLANS_URLS,
} as const;

/** Verified backend API endpoints for `SuperadminPlansPricingCatalogQueryController` & `CommandController`. */
export const SUPERADMIN_PLANS_PRICING_CATALOG_API = {
  list: '/api/v1/superadmin/plans/catalog',
  detail: (id: string) => `/api/v1/superadmin/plans/catalog/${encodeURIComponent(id)}`,
  create: '/api/v1/superadmin/plans/catalog',
  update: (id: string) => `/api/v1/superadmin/plans/catalog/${encodeURIComponent(id)}`,
} as const;
