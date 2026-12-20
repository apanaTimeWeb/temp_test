import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';

/** Canonical route contract for the admin navigation sidebar across all eleven canonical domains. */
export const ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES = {
  DASHBOARD: ADMIN_ROUTES.DASHBOARD,
  MEMBERS: ADMIN_ROUTES.MEMBERS,
  SEATS: ADMIN_ROUTES.SEATS,
  SHIFTS: ADMIN_ROUTES.SHIFTS,
  LOCKERS: ADMIN_ROUTES.LOCKERS,
  FINANCE: ADMIN_ROUTES.FINANCE,
  ACCOUNTING: ADMIN_ROUTES.ACCOUNTING,
  ASSETS: ADMIN_ROUTES.ASSETS,
  STAFF: ADMIN_ROUTES.STAFF,
  SETTINGS: ADMIN_ROUTES.SETTINGS,
  COMMUNICATION: ADMIN_ROUTES.COMMUNICATION,
} as const;

/** Canonical route/API contract for admin navigation sidebar (Rule 11: strictly _ROUTES and _API exports). */
export const ADMIN_ADMIN_NAVIGATION_SIDEBAR_API = {
  CONTRACT_MISSING: null as string | null,
} as const;
