// RESPONSIBILITY: Centralized canonical URL and endpoint definitions for Superadmin Branch Management (Rule 11).
const SUPERADMIN_BRANCHES_OVERVIEW_URLS = {
  BRANCHES_LIST: '/superadmin/superadmin_branches/branches_overview',
  PLANS_CATALOG: '/superadmin/superadmin_plans/plans_pricing_catalog',
} as const;

export const SUPERADMIN_BRANCHES_OVERVIEW_ROUTES = {
  SUPERADMIN_BRANCHES_OVERVIEW_URLS,
} as const;

/** Verified backend API endpoints for `SuperadminBranchesOverviewQueryController` & `CommandController`. */
export const SUPERADMIN_BRANCHES_OVERVIEW_API = {
  list: '/api/v1/superadmin/branches',
  libraries: '/api/v1/superadmin/branches/libraries',
  auditLogs: (id: string) => `/api/v1/superadmin/branches/${encodeURIComponent(id)}/audit-logs`,
  create: '/api/v1/superadmin/branches',
  update: (id: string) => `/api/v1/superadmin/branches/${encodeURIComponent(id)}`,
  updateStatus: (id: string) => `/api/v1/superadmin/branches/${encodeURIComponent(id)}/status`,
  close: '/api/v1/superadmin/branches/close',
  transferManager: '/api/v1/superadmin/branches/transfer-manager',
} as const;
