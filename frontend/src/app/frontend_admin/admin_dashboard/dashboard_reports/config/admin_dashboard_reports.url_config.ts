/** Canonical browser route and source-observed API contract for dashboard reports. */
export const ADMIN_DASHBOARD_REPORTS_ROUTES = {
  ROOT: '/admin/admin_dashboard/dashboard_reports',
} as const;

/** Backend endpoint verified against admin-dashboard-reports.controller.ts (GET /api/v1/admin/reports). */
export const ADMIN_DASHBOARD_REPORTS_API = {
  LIST: '/api/v1/admin/reports',
} as const;
