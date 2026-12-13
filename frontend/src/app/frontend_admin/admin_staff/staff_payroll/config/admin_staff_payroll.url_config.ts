import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';

export const ADMIN_STAFF_PAYROLL_ROUTES = {
  INDEX: ADMIN_ROUTES.STAFF_PAYROLL,
} as const;

export const ADMIN_STAFF_PAYROLL_API = {
  LIST: '/api/v1/admin/staff_payroll',
  DISBURSE: '/api/v1/admin/staff_payroll/disburse',
  SLIP: (id: string) => `/api/v1/admin/staff_payroll/${id}/slip`,
} as const;

export const PAYROLL_MONTHS = [
  { id: '2026-11', label: 'November 2026' },
  { id: '2026-10', label: 'October 2026' },
  { id: '2026-09', label: 'September 2026' },
] as const;
