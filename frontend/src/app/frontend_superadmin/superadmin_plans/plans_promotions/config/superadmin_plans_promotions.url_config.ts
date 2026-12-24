// RESPONSIBILITY: Define canonical route and 1:1 paired backend API constants for plans_promotions (Rule 11: strictly 2 exports).
// FLOW: Feature caller -> superadmin_plans_promotions.url_config.ts -> typed constants -> owning route or API caller.

const SUPERADMIN_BILLING_PROMO_CODES_URLS = {
  PAGE: '/superadmin/superadmin_plans/plans_promotions',
  SCREEN: '/superadmin/superadmin_plans/plans_promotions',
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
} as const;

export const SUPERADMIN_PLANS_PROMOTIONS_ROUTES = {
  SUPERADMIN_BILLING_PROMO_CODES_URLS,
} as const;

/** Verified backend API endpoints for `SuperadminPlansPromotionsQueryController` & `CommandController`. */
export const SUPERADMIN_PLANS_PROMOTIONS_API = {
  list: '/api/v1/superadmin/plans/promotions',
  planOptions: '/api/v1/superadmin/plans/promotions/plan-options',
  detail: (id: string) => `/api/v1/superadmin/plans/promotions/${encodeURIComponent(id)}`,
  create: '/api/v1/superadmin/plans/promotions',
  update: (id: string) => `/api/v1/superadmin/plans/promotions/${encodeURIComponent(id)}`,
  remove: (id: string) => `/api/v1/superadmin/plans/promotions/${encodeURIComponent(id)}`,
} as const;
