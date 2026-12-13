import { ADMIN_ROUTES } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_constants/AdminApplicationRoutes';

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

/** Compatibility name retained for current navigation consumers; values remain owned here. */
export const ADMIN_NAVIGATION_URLS = ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES;

/** Canonical role/submodule API contract; this navigation-only module has no verified API operation. */
export const ADMIN_ADMIN_NAVIGATION_SIDEBAR_API = {
  CONTRACT_MISSING: null as string | null,
} as const;
