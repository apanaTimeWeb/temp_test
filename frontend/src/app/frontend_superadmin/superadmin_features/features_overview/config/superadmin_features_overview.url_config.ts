// RESPONSIBILITY: URL configurations and endpoint paths for SuperAdmin Feature & Module Control.

export const SUPERADMIN_FEATURES_URL_CONFIG = Object.freeze({
  PAGE_ROUTE: '/superadmin/superadmin_features/features_overview',
  API_ROUTES: {
    PLATFORM_MODULES: '/api/v1/superadmin/features/overview',
    TOGGLE_MODULE: '/api/v1/superadmin/features/overview/toggle',
    PLAN_ENTITLEMENTS: '/api/v1/superadmin/features/overview/plan-entitlements',
    SIMULATE_API_GUARD: '/api/v1/superadmin/features/overview/simulate-guard',
    TENANT_OVERRIDES: '/api/v1/superadmin/features/overview/tenant-overrides',
    TENANT_OVERRIDE_DELETE: (overrideId: string) =>
      `/api/v1/superadmin/features/overview/tenant-overrides/${encodeURIComponent(overrideId)}`,
  },
  TENANTS_API: '/api/v1/superadmin/features/overview/libraries',
});
