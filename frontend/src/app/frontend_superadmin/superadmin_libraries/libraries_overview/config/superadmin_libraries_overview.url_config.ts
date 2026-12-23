// RESPONSIBILITY: Define canonical route/configuration constants for libraries overview.
const SUPERADMIN_LIBRARIES_URLS = {
  PAGE: '/superadmin/superadmin_libraries',
  LIST: '/superadmin/superadmin_libraries',
  ADD_LIBRARY: '/superadmin/superadmin_libraries/libraries_overview',
} as const;

const SUPERADMIN_LIBRARIES_OVERVIEW_URLS = {
  PAGE: "/superadmin/superadmin_libraries/libraries_overview",
  SCREEN: "/superadmin/superadmin_libraries/libraries_overview",
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
  IMPERSONATE_ADMIN_TARGET: '/admin/admin_dashboard/dashboard_overview',
} as const;

const CANONICAL_OWNER_ROUTE = '/superadmin/superadmin_libraries/libraries_overview';

const SUPERADMIN_LIBRARIES_OVERVIEW_WORKFLOW_URLS = {
  facility_asset_maintenance: `${CANONICAL_OWNER_ROUTE}?view=facility_asset_maintenance`,
  facility_asset_registry: `${CANONICAL_OWNER_ROUTE}?view=facility_asset_registry`,
  facility_maintenance_work_orders: `${CANONICAL_OWNER_ROUTE}?view=facility_maintenance_work_orders`,
  facility_power_management: `${CANONICAL_OWNER_ROUTE}?view=facility_power_management`,
  library_capacity_analysis: `${CANONICAL_OWNER_ROUTE}?view=library_capacity_analysis`,
  library_capacity_gap_filling: `${CANONICAL_OWNER_ROUTE}?view=library_capacity_gap_filling`,
  library_capacity_scaling_recommendations: `${CANONICAL_OWNER_ROUTE}?view=library_capacity_scaling_recommendations`,
  library_offline_operations: `${CANONICAL_OWNER_ROUTE}?view=library_offline_operations`,
  library_shift_gap_analysis: `${CANONICAL_OWNER_ROUTE}?view=library_shift_gap_analysis`,
  library_waitlist_automation: `${CANONICAL_OWNER_ROUTE}?view=library_waitlist_automation`,
} as const;

export const SUPERADMIN_LIBRARIES_OVERVIEW_ROUTES = {
  SUPERADMIN_LIBRARIES_URLS: SUPERADMIN_LIBRARIES_URLS,
  SUPERADMIN_LIBRARIES_OVERVIEW_URLS: SUPERADMIN_LIBRARIES_OVERVIEW_URLS,
  SUPERADMIN_LIBRARIES_OVERVIEW_WORKFLOW_URLS: SUPERADMIN_LIBRARIES_OVERVIEW_WORKFLOW_URLS,
} as const;

/** Verified backend API endpoints for `LibraryDirectoryQueryController` & `CommandController`. */
export const SUPERADMIN_LIBRARIES_OVERVIEW_API = {
  list: '/api/v1/superadmin/libraries/directory',
  plans: '/api/v1/superadmin/libraries/directory/plans',
  planOptions: '/api/v1/superadmin/libraries/directory/plan-options',
  validatePromotion: (code: string, planId: string, billingCycle: string) => {
    const qs = new URLSearchParams({ code: code.trim().toUpperCase(), planId, billingCycle });
    return `/api/v1/superadmin/libraries/directory/validate-promotion?${qs.toString()}`;
  },
  organization: (libraryId: string) => `/api/v1/superadmin/libraries/directory/${encodeURIComponent(libraryId)}/organization`,
  create: '/api/v1/superadmin/libraries/directory',
  replace: (id: string) => `/api/v1/superadmin/libraries/directory/${encodeURIComponent(id)}`,
  setStatus: (id: string) => `/api/v1/superadmin/libraries/directory/${encodeURIComponent(id)}/status`,
  setSettings: (id: string) => `/api/v1/superadmin/libraries/directory/${encodeURIComponent(id)}/settings`,
  createAdminAccount: (id: string) => `/api/v1/superadmin/libraries/directory/${encodeURIComponent(id)}/admin-account`,
  impersonate: (id: string) => `/api/v1/superadmin/libraries/directory/${encodeURIComponent(id)}/impersonate`,
  delete: (id: string) => `/api/v1/superadmin/libraries/directory/${encodeURIComponent(id)}`,
} as const;
