// RESPONSIBILITY: Exact 1:1 map linking every Manager portal route prefix (37 submodules) to its canonical backend moduleId.
export interface ManagerFeatureRouteMapping {
  readonly href: string;
  readonly moduleId: string;
}

export const MANAGER_FEATURE_ROUTE_MAPPINGS: readonly ManagerFeatureRouteMapping[] = Object.freeze([
  { href: '/frontend_manager/manager_dashboard/dashboard_overview', moduleId: 'manager:dashboard-overview' },
  { href: '/frontend_manager/manager_dashboard/dashboard_reports', moduleId: 'manager:dashboard-reports' },
  { href: '/frontend_manager/manager_members/members_enquiries', moduleId: 'manager:members-enquiries' },
  { href: '/frontend_manager/manager_members/members_directory', moduleId: 'manager:members-directory' },
  { href: '/frontend_manager/manager_members/members_new_admission', moduleId: 'manager:members-new-admission' },
  { href: '/frontend_manager/manager_members/members_group_admission', moduleId: 'manager:members-group-admission' },
  { href: '/frontend_manager/manager_members/members_alumni', moduleId: 'manager:members-alumni' },
  { href: '/frontend_manager/manager_members/members_referral_bonus', moduleId: 'manager:members-referral-bonus' },
  { href: '/frontend_manager/manager_members/members_id_card_generator', moduleId: 'manager:members-id-card-generator' },
  { href: '/frontend_manager/manager_seats_shifts_lockers/seats_matrix', moduleId: 'manager:seats-matrix' },
  { href: '/frontend_manager/manager_seats_shifts_lockers/seats_history', moduleId: 'manager:seats-history' },
  { href: '/frontend_manager/manager_seats_shifts_lockers/lockers_management', moduleId: 'manager:lockers-management' },
  { href: '/frontend_manager/manager_finance/finance_collect_fee', moduleId: 'manager:finance-collect-fee' },
  { href: '/frontend_manager/manager_finance/finance_subscriptions', moduleId: 'manager:finance-subscriptions' },
  { href: '/frontend_manager/manager_finance/finance_renewals', moduleId: 'manager:finance-renewals' },
  { href: '/frontend_manager/manager_finance/finance_payment_promises', moduleId: 'manager:finance-payment-promises' },
  { href: '/frontend_manager/manager_finance/finance_trust_scores', moduleId: 'manager:finance-trust-scores' },
  { href: '/frontend_manager/manager_finance/finance_security_deposits', moduleId: 'manager:finance-security-deposits' },
  { href: '/frontend_manager/manager_finance/finance_fines_payments', moduleId: 'manager:finance-fines-payments' },
  { href: '/frontend_manager/manager_finance/finance_auto_suspend', moduleId: 'manager:finance-auto-suspend' },
  { href: '/frontend_manager/manager_attendance/attendance_daily', moduleId: 'manager:attendance-daily' },
  { href: '/frontend_manager/manager_attendance/attendance_staff', moduleId: 'manager:attendance-staff' },
  { href: '/frontend_manager/manager_attendance/attendance_monthly_history', moduleId: 'manager:attendance-monthly-history' },
  { href: '/frontend_manager/manager_attendance/attendance_absentee_report', moduleId: 'manager:attendance-absentee-report' },
  { href: '/frontend_manager/manager_attendance/attendance_qr_scanner', moduleId: 'manager:attendance-qr-scanner' },
  { href: '/frontend_manager/manager_accounts_assets/accounts_expenses', moduleId: 'manager:accounting-expenses' },
  { href: '/frontend_manager/manager_accounts_assets/accounts_daily_settlement', moduleId: 'manager:accounting-daily-settlement' },
  { href: '/frontend_manager/manager_accounts_assets/accounts_seat_gap_report', moduleId: 'manager:accounting-seat-gap-report' },
  { href: '/frontend_manager/manager_accounts_assets/assets_register', moduleId: 'manager:assets-register' },
  { href: '/frontend_manager/manager_accounts_assets/assets_maintenance', moduleId: 'manager:assets-maintenance' },
  { href: '/frontend_manager/manager_communication/communication_complaints', moduleId: 'manager:communication-complaints' },
  { href: '/frontend_manager/manager_communication/communication_notification_center', moduleId: 'manager:communication-notification-center' },
  { href: '/frontend_manager/manager_communication/communication_whatsapp_logs', moduleId: 'manager:communication-whatsapp-logs' },
  { href: '/frontend_manager/manager_communication/communication_whatsapp_templates', moduleId: 'manager:communication-whatsapp-templates' },
  { href: '/frontend_manager/manager_settings/settings_help_support', moduleId: 'manager:settings-help-support' },
  { href: '/frontend_manager/manager_settings/settings_branch_info', moduleId: 'manager:settings-branch-info' },
  { href: '/frontend_manager/manager_settings/settings_security', moduleId: 'manager:settings-security' },
]);

function normalizeManagerPath(pathname: string): string {
  const clean = pathname.split('?')[0]?.split('#')[0] ?? '';
  if (clean === '/manager') {
    return '/frontend_manager/manager_dashboard/dashboard_overview';
  }
  if (clean.startsWith('/manager/')) {
    if (clean === '/manager/reports' || clean === '/manager/dashboard_reports') {
      return '/frontend_manager/manager_dashboard/dashboard_reports';
    }
    if (clean === '/manager/dashboard' || clean === '/manager/manager_dashboard') {
      return '/frontend_manager/manager_dashboard/dashboard_overview';
    }
    return `/frontend_manager/${clean.slice('/manager/'.length)}`;
  }
  return clean;
}

export function resolveManagerModuleIdForPath(pathname: string | null | undefined): string | null {
  if (!pathname) return null;
  const normalized = normalizeManagerPath(pathname);
  const match = MANAGER_FEATURE_ROUTE_MAPPINGS.find(
    (item) => normalized === item.href || normalized.startsWith(`${item.href}/`),
  );
  return match ? match.moduleId : null;
}

export function mapManagerModuleIdsToHrefs(moduleIds: readonly string[]): readonly string[] {
  const targetSet = new Set(moduleIds);
  return MANAGER_FEATURE_ROUTE_MAPPINGS.filter((item) => targetSet.has(item.moduleId)).map((item) => item.href);
}
