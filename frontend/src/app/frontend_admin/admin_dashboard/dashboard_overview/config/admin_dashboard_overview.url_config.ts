import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';

/** Canonical UI route contract for admin_dashboard/dashboard_overview. */
export const ADMIN_DASHBOARD_OVERVIEW_ROUTES = {
  ROOT: '/admin/admin_dashboard/dashboard_overview',
  MEMBERS_DIRECTORY: ADMIN_ROUTES.MEMBERS_DIRECTORY,
  SEATS_MATRIX: ADMIN_ROUTES.SEATS_MATRIX,
  FINANCE_PAYMENTS: ADMIN_ROUTES.FINANCE_PAYMENTS,
} as const;

/** Verified 1:1 API contract wired to backend /api/v1/admin/dashboard/overview. */
export const ADMIN_DASHBOARD_OVERVIEW_API = {
  GET: '/api/v1/admin/dashboard/overview',
  BRANCH_SUMMARY: '/api/v1/admin/dashboard/overview/branch-summary',
} as const;
