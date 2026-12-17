import { ADMIN_LOCKERS_ROOT } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/applicationInfrastructureAdminRouteConstants';
export { ADMIN_LOCKERS_ROOT };

/** Canonical route and observed API URL contract for locker management. */
const adminLockersRoute = (view: string): string => {
  const routes: Record<string, string> = {
    lockers: '/admin/admin_lockers/lockers_matrix',
    matrix: '/admin/admin_lockers/lockers_matrix',
  };
  return routes[view] ?? '/admin/admin_lockers/lockers_matrix';
};

export const ADMIN_LOCKERS_ROUTE_LOCKERS = adminLockersRoute('lockers');
export const ADMIN_LOCKERS_ROUTE_MATRIX = adminLockersRoute('matrix');
export const ADMIN_LOCKERS_API_LOCKERS = '/api/v1/admin/seats_shifts_lockers/lockers' as const;
export const ADMIN_LOCKERS_URLS = {
  ROOT: ADMIN_LOCKERS_ROOT,
  ROUTE_LOCKERS: ADMIN_LOCKERS_ROUTE_LOCKERS,
  ROUTE_MATRIX: ADMIN_LOCKERS_ROUTE_MATRIX,
  LOCKERS: ADMIN_LOCKERS_API_LOCKERS,
  LOCKERS_BULK: `${ADMIN_LOCKERS_API_LOCKERS}/bulk`,
  LOCKER_BY_ID: (lockerId: string) => `${ADMIN_LOCKERS_API_LOCKERS}/${encodeURIComponent(lockerId)}`,
  POLICY: `${ADMIN_LOCKERS_API_LOCKERS}/policy`,
} as const;
