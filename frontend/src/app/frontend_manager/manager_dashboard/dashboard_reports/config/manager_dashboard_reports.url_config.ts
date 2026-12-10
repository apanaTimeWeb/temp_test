/** Canonical route and API contracts for manager dashboard reports. */
const ROOT = '/frontend_manager/manager_dashboard/dashboard_reports' as const;

export const MANAGER_DASHBOARD_REPORTS_ROUTES = {
  root: ROOT,
  REPORTS: ROOT,
} as const;

export const MANAGER_DASHBOARD_REPORTS_API = {
  REPORTS: '/api/v1/manager/dashboard/reports',
} as const;
