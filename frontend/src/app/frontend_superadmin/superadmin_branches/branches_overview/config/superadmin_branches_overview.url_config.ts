// RESPONSIBILITY: Centralized URL and endpoint definitions for Superadmin Branch Management.
export const SUPERADMIN_BRANCHES_OVERVIEW_URLS = {
  BRANCHES_LIST: '/superadmin/superadmin_branches/branches_overview',
  BRANCH_CREATE: '/superadmin/superadmin_branches/branches_overview?action=create',
  BRANCH_LIFECYCLE: '/superadmin/superadmin_branches/branches_overview?tab=lifecycle',
  LIBRARIES_OVERVIEW: '/superadmin/superadmin_libraries/libraries_overview',
  PLANS_CATALOG: '/superadmin/superadmin_plans/plans_pricing_catalog',
  DASHBOARD: '/superadmin/superadmin_dashboard/dashboard_overview',
} as const;

export const SUPERADMIN_BRANCHES_OVERVIEW_ROUTES = {
  SUPERADMIN_BRANCHES_OVERVIEW_URLS: SUPERADMIN_BRANCHES_OVERVIEW_URLS,
} as const;

/** Verified backend API endpoints for `SuperadminBranchesOverviewQueryController` & `CommandController`. */
export const SUPERADMIN_BRANCHES_OVERVIEW_API = {
  list: '/api/v1/superadmin/branches',
  libraries: '/api/v1/superadmin/branches/libraries',
  create: '/api/v1/superadmin/branches',
  update: (id: string) => `/api/v1/superadmin/branches/${id}`,
  updateStatus: (id: string) => `/api/v1/superadmin/branches/${id}/status`,
  close: '/api/v1/superadmin/branches/close',
  transferManager: '/api/v1/superadmin/branches/transfer-manager',
} as const;
