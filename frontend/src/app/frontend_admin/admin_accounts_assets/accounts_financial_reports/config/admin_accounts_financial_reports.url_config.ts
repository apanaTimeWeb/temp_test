// RESPONSIBILITY: Define canonical route and API endpoint constants for accounts_financial_reports.
import { ADMIN_ROUTES } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_constants/AdminApplicationRoutes';

export const ADMIN_ACCOUNTS_FINANCIAL_REPORTS_ROUTES = {
  ROOT: ADMIN_ROUTES.ACCOUNTS_FINANCIAL_REPORTS,
} as const;

export const ADMIN_ACCOUNTS_FINANCIAL_REPORTS_API = {
  FINANCIAL: '/api/v1/admin/accounting/reports/financial',
} as const;
