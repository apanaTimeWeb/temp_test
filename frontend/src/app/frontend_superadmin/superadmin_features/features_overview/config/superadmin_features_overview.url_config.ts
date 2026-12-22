// RESPONSIBILITY: Strict Rule 11 URL & API endpoint registry for superadmin_features/features_overview.

export const SUPERADMIN_FEATURES_OVERVIEW_ROUTES = Object.freeze({
  PAGE_ROUTE: '/superadmin/superadmin_features/features_overview',
} as const);

export const SUPERADMIN_FEATURES_OVERVIEW_API = Object.freeze({
  PLATFORM_MODULES: '/api/v1/superadmin/features/overview',
  TOGGLE_MODULE: '/api/v1/superadmin/features/overview/toggle',
  PLAN_ENTITLEMENTS: '/api/v1/superadmin/features/overview/plan-entitlements',
  SIMULATE_API_GUARD: '/api/v1/superadmin/features/overview/simulate-guard',
  TENANT_OVERRIDES: '/api/v1/superadmin/features/overview/tenant-overrides',
  TENANT_OVERRIDE_DELETE: (overrideId: string) =>
    `/api/v1/superadmin/features/overview/tenant-overrides/${encodeURIComponent(overrideId)}`,
  TENANTS_API: '/api/v1/superadmin/features/overview/libraries',
} as const);
