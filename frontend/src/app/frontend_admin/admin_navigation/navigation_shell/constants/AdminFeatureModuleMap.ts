// RESPONSIBILITY: Exact 1:1 map linking every Admin portal route prefix (34 submodules) to its canonical backend moduleId.
import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';

export interface AdminFeatureRouteMapping {
  readonly href: string;
  readonly moduleId: string;
}

export const ADMIN_FEATURE_ROUTE_MAPPINGS: readonly AdminFeatureRouteMapping[] = Object.freeze([
  { href: ADMIN_ROUTES.DASHBOARD_OVERVIEW, moduleId: 'admin:dashboard-overview' },
  { href: ADMIN_ROUTES.DASHBOARD_REPORTS, moduleId: 'admin:dashboard-reports' },
  { href: ADMIN_ROUTES.MEMBERS_DIRECTORY, moduleId: 'admin:members-directory' },
  { href: ADMIN_ROUTES.MEMBERS_ENQUIRIES, moduleId: 'admin:members-enquiries' },
  { href: ADMIN_ROUTES.MEMBERS_PLANS, moduleId: 'admin:members-plans' },
  { href: ADMIN_ROUTES.MEMBERS_COUPONS, moduleId: 'admin:members-coupons' },
  { href: ADMIN_ROUTES.MEMBERS_BLACKLIST, moduleId: 'admin:members-blacklist' },
  { href: ADMIN_ROUTES.SEATS_MATRIX, moduleId: 'admin:seats-matrix' },
  { href: ADMIN_ROUTES.SEATS_MANAGEMENT, moduleId: 'admin:seats-management' },
  { href: ADMIN_ROUTES.SHIFTS_MANAGEMENT, moduleId: 'admin:shifts-management' },
  { href: ADMIN_ROUTES.SHIFTS_GAP, moduleId: 'admin:shifts-gap' },
  { href: ADMIN_ROUTES.LOCKERS_MATRIX, moduleId: 'admin:lockers-matrix' },
  { href: ADMIN_ROUTES.FINANCE_PAYMENTS, moduleId: 'admin:finance-payments' },
  { href: ADMIN_ROUTES.FINANCE_REFUNDS, moduleId: 'admin:finance-refunds' },
  { href: ADMIN_ROUTES.FINANCE_REFERRALS, moduleId: 'admin:finance-referrals' },
  { href: ADMIN_ROUTES.FINANCE_AUTO_SUSPEND, moduleId: 'admin:finance-auto-suspend' },
  { href: ADMIN_ROUTES.FINANCE_SECURITY_DEPOSITS, moduleId: 'admin:finance-security-deposits' },
  { href: ADMIN_ROUTES.ACCOUNTS_DAILY_SETTLEMENT, moduleId: 'admin:accounting-daily-settlement' },
  { href: ADMIN_ROUTES.ACCOUNTS_EXPENSES, moduleId: 'admin:accounting-expenses' },
  { href: ADMIN_ROUTES.ACCOUNTS_FINANCIAL_REPORTS, moduleId: 'admin:accounting-financial-reports' },
  { href: ADMIN_ROUTES.ACCOUNTS_SEAT_GAP_REPORT, moduleId: 'admin:accounting-seat-gap-report' },
  { href: ADMIN_ROUTES.ASSETS_REGISTER, moduleId: 'admin:assets-register' },
  { href: ADMIN_ROUTES.ASSETS_MAINTENANCE, moduleId: 'admin:assets-register' },
  { href: ADMIN_ROUTES.COMMUNICATION_NOTICES, moduleId: 'admin:communication-notices' },
  { href: ADMIN_ROUTES.COMMUNICATION_COMPLAINTS, moduleId: 'admin:communication-complaints' },
  { href: ADMIN_ROUTES.COMMUNICATION_NOTIFICATION_CENTER, moduleId: 'admin:communication-notification-center' },
  { href: ADMIN_ROUTES.COMMUNICATION_WHATSAPP_TEMPLATES, moduleId: 'admin:communication-whatsapp-templates' },
  { href: ADMIN_ROUTES.COMMUNICATION_WHATSAPP_LOGS, moduleId: 'admin:communication-whatsapp-logs' },
  { href: ADMIN_ROUTES.STAFF_DIRECTORY, moduleId: 'admin:staff-directory' },
  { href: ADMIN_ROUTES.STAFF_ATTENDANCE, moduleId: 'admin:staff-attendance' },
  { href: ADMIN_ROUTES.STAFF_PAYROLL, moduleId: 'admin:staff-payroll' },
  { href: ADMIN_ROUTES.SETTINGS_PROFILE, moduleId: 'admin:settings-profile' },
  { href: ADMIN_ROUTES.SETTINGS_BRANCHES, moduleId: 'admin:settings-branches' },
  { href: ADMIN_ROUTES.SETTINGS_SECURITY, moduleId: 'admin:settings-security' },
  { href: ADMIN_ROUTES.SETTINGS_SUPPORT, moduleId: 'admin:settings-support' },
]);

function normalizeAdminPath(pathname: string): string {
  const clean = pathname.split('?')[0]?.split('#')[0] ?? '';
  if (clean.startsWith('/frontend_admin/')) {
    return `/admin/${clean.slice('/frontend_admin/'.length)}`;
  }
  return clean;
}

export function resolveAdminModuleIdForPath(pathname: string | null | undefined): string | null {
  if (!pathname) return null;
  const normalized = normalizeAdminPath(pathname);
  const match = ADMIN_FEATURE_ROUTE_MAPPINGS.find(
    (item) => normalized === item.href || normalized.startsWith(`${item.href}/`),
  );
  return match ? match.moduleId : null;
}

export function mapAdminModuleIdsToHrefs(moduleIds: readonly string[]): readonly string[] {
  const targetSet = new Set(moduleIds);
  return ADMIN_FEATURE_ROUTE_MAPPINGS.filter((item) => targetSet.has(item.moduleId)).map((item) => item.href);
}
