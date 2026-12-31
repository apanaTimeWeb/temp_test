// RESPONSIBILITY: Module-local WET mirror of all 34 Admin and 36 Manager submodules matching backend core-feature-entitlement.catalog.ts 1:1.
import type {
  FeatureCategory,
  FeaturePortalScope,
  ModuleDefinition,
  PlanTier,
  PlatformModuleState,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';

type SubmoduleTuple = readonly [
  id: string,
  key: string,
  domain: string,
  name: string,
  parentModuleId: string,
  isCore: boolean,
  category: FeatureCategory,
  minPlanTier: PlanTier,
  iconName: string,
];

const ADMIN_SUBMODULE_TUPLES: readonly SubmoduleTuple[] = [
  ['admin:dashboard-overview', 'dashboard-overview', 'dashboard', 'Dashboard Overview', 'mod_dashboard', true, 'core', 'Starter', 'LayoutDashboard'],
  ['admin:dashboard-reports', 'dashboard-reports', 'dashboard', 'Reports & Analytics', 'mod_reports', false, 'core', 'Professional', 'FileText'],
  ['admin:members-directory', 'members-directory', 'members', 'Members Directory', 'mod_members', true, 'core', 'Starter', 'Users'],
  ['admin:members-enquiries', 'members-enquiries', 'members', 'Enquiries', 'mod_members', false, 'core', 'Starter', 'Users'],
  ['admin:members-plans', 'members-plans', 'members', 'Plans & Packages', 'mod_members', true, 'core', 'Starter', 'Users'],
  ['admin:members-coupons', 'members-coupons', 'members', 'Coupons & Discounts', 'mod_finance', false, 'finance', 'Professional', 'Wallet'],
  ['admin:members-blacklist', 'members-blacklist', 'members', 'Blacklist', 'mod_members', false, 'core', 'Professional', 'Users'],
  ['admin:seats-matrix', 'seats-matrix', 'seats', 'Seat Matrix', 'mod_seats', true, 'operations', 'Starter', 'Layers'],
  ['admin:seats-management', 'seats-management', 'seats', 'Seats Management', 'mod_seats', true, 'operations', 'Starter', 'Layers'],
  ['admin:shifts-management', 'shifts-management', 'shifts', 'Shifts Management', 'mod_seats', true, 'operations', 'Starter', 'Layers'],
  ['admin:shifts-gap', 'shifts-gap', 'shifts', 'Shift Gap Analytics', 'mod_analytics', false, 'developer', 'Professional', 'Zap'],
  ['admin:lockers-matrix', 'lockers-matrix', 'lockers', 'Locker Matrix', 'mod_lockers', false, 'operations', 'Professional', 'Box'],
  ['admin:finance-payments', 'finance-payments', 'finance', 'Payments', 'mod_finance', true, 'finance', 'Starter', 'Wallet'],
  ['admin:finance-refunds', 'finance-refunds', 'finance', 'Refunds Approval', 'mod_finance', false, 'finance', 'Starter', 'Wallet'],
  ['admin:finance-referrals', 'finance-referrals', 'finance', 'Referrals', 'mod_finance', false, 'finance', 'Professional', 'Wallet'],
  ['admin:finance-auto-suspend', 'finance-auto-suspend', 'finance', 'Auto Suspend & Defaulters', 'mod_finance', false, 'finance', 'Professional', 'Wallet'],
  ['admin:finance-security-deposits', 'finance-security-deposits', 'finance', 'Security Deposits Ledger', 'mod_finance', false, 'finance', 'Starter', 'Wallet'],
  ['admin:accounting-daily-settlement', 'accounting-daily-settlement', 'accounting', 'Daily Settlement', 'mod_accounts', false, 'finance', 'Professional', 'Calculator'],
  ['admin:accounting-expenses', 'accounting-expenses', 'accounting', 'Expenses', 'mod_accounts', false, 'finance', 'Professional', 'Calculator'],
  ['admin:accounting-financial-reports', 'accounting-financial-reports', 'accounting', 'Financial Reports', 'mod_accounts', false, 'finance', 'Professional', 'Calculator'],
  ['admin:accounting-seat-gap-report', 'accounting-seat-gap-report', 'accounting', 'Seat Gap Report', 'mod_analytics', false, 'developer', 'Professional', 'Zap'],
  ['admin:assets-register', 'assets-register', 'assets', 'Assets Register', 'mod_accounts', false, 'operations', 'Enterprise', 'Box'],
  ['admin:communication-notices', 'communication-notices', 'communication', 'Notices', 'mod_communication', false, 'engagement', 'Starter', 'BellRing'],
  ['admin:communication-complaints', 'communication-complaints', 'communication', 'Complaints', 'mod_communication', false, 'engagement', 'Starter', 'BellRing'],
  ['admin:communication-notification-center', 'communication-notification-center', 'communication', 'Notification Center', 'mod_communication', false, 'engagement', 'Starter', 'BellRing'],
  ['admin:communication-whatsapp-templates', 'communication-whatsapp-templates', 'communication', 'WhatsApp Templates', 'mod_whatsapp', false, 'engagement', 'Professional', 'MessageSquare'],
  ['admin:communication-whatsapp-logs', 'communication-whatsapp-logs', 'communication', 'WhatsApp Logs', 'mod_whatsapp', false, 'engagement', 'Professional', 'MessageSquare'],
  ['admin:staff-directory', 'staff-directory', 'staff', 'Staff & Managers', 'mod_staff', false, 'operations', 'Professional', 'UserCheck'],
  ['admin:staff-attendance', 'staff-attendance', 'staff', 'Staff Attendance & Shifts', 'mod_staff', false, 'operations', 'Professional', 'UserCheck'],
  ['admin:staff-payroll', 'staff-payroll', 'staff', 'Staff Payroll & Salaries', 'mod_staff', false, 'operations', 'Enterprise', 'UserCheck'],
  ['admin:settings-profile', 'settings-profile', 'settings', 'Admin Profile', 'mod_dashboard', true, 'core', 'Starter', 'LayoutDashboard'],
  ['admin:settings-branches', 'settings-branches', 'settings', 'Branches', 'mod_dashboard', true, 'core', 'Starter', 'LayoutDashboard'],
  ['admin:settings-security', 'settings-security', 'settings', 'Security & Sessions', 'mod_dashboard', true, 'core', 'Starter', 'KeyRound'],
  ['admin:settings-support', 'settings-support', 'settings', 'Support', 'mod_dashboard', true, 'core', 'Starter', 'LayoutDashboard'],
];

const MANAGER_SUBMODULE_TUPLES: readonly SubmoduleTuple[] = [
  ['manager:dashboard-overview', 'dashboard-overview', 'dashboard', 'Dashboard Overview', 'mod_dashboard', true, 'core', 'Starter', 'LayoutDashboard'],
  ['manager:dashboard-reports', 'dashboard-reports', 'dashboard', 'Reports & Analytics', 'mod_reports', false, 'core', 'Professional', 'FileText'],
  ['manager:members-enquiries', 'members-enquiries', 'members', 'Enquiries', 'mod_members', false, 'core', 'Starter', 'Users'],
  ['manager:members-directory', 'members-directory', 'members', 'Member Directory', 'mod_members', true, 'core', 'Starter', 'Users'],
  ['manager:members-new-admission', 'members-new-admission', 'members', 'New Admission', 'mod_members', true, 'core', 'Starter', 'Users'],
  ['manager:members-group-admission', 'members-group-admission', 'members', 'Group Admission', 'mod_members', false, 'core', 'Professional', 'Users'],
  ['manager:members-alumni', 'members-alumni', 'members', 'Alumni', 'mod_members', false, 'core', 'Professional', 'Users'],
  ['manager:members-referral-bonus', 'members-referral-bonus', 'members', 'Referral Bonus', 'mod_finance', false, 'finance', 'Professional', 'Wallet'],
  ['manager:members-id-card-generator', 'members-id-card-generator', 'members', 'ID Card Generator', 'mod_barcode_qr', false, 'operations', 'Professional', 'QrCode'],
  ['manager:seats-matrix', 'seats-matrix', 'seats', 'Seat Matrix', 'mod_seats', true, 'operations', 'Starter', 'Layers'],
  ['manager:seats-history', 'seats-history', 'seats', 'Seat History', 'mod_seats', false, 'operations', 'Professional', 'Layers'],
  ['manager:lockers-management', 'lockers-management', 'lockers', 'Lockers', 'mod_lockers', false, 'operations', 'Professional', 'Box'],
  ['manager:finance-collect-fee', 'finance-collect-fee', 'finance', 'Collect Fee', 'mod_finance', true, 'finance', 'Starter', 'Wallet'],
  ['manager:finance-subscriptions', 'finance-subscriptions', 'finance', 'Subscriptions', 'mod_finance', true, 'finance', 'Starter', 'Wallet'],
  ['manager:finance-renewals', 'finance-renewals', 'finance', 'Renewals', 'mod_finance', true, 'finance', 'Starter', 'Wallet'],
  ['manager:finance-payment-promises', 'finance-payment-promises', 'finance', 'Payment Promises', 'mod_finance', false, 'finance', 'Professional', 'Wallet'],
  ['manager:finance-trust-scores', 'finance-trust-scores', 'finance', 'Trust Scores', 'mod_analytics', false, 'developer', 'Professional', 'Zap'],
  ['manager:finance-security-deposits', 'finance-security-deposits', 'finance', 'Security Deposits', 'mod_finance', false, 'finance', 'Starter', 'Wallet'],
  ['manager:finance-fines-payments', 'finance-fines-payments', 'finance', 'Fines & Payments', 'mod_finance', false, 'finance', 'Professional', 'Wallet'],
  ['manager:finance-auto-suspend', 'finance-auto-suspend', 'finance', 'Auto Suspend', 'mod_finance', false, 'finance', 'Professional', 'Wallet'],
  ['manager:attendance-daily', 'attendance-daily', 'attendance', 'Daily Attendance', 'mod_attendance', true, 'operations', 'Starter', 'Fingerprint'],
  ['manager:attendance-staff', 'attendance-staff', 'attendance', 'Staff Attendance', 'mod_attendance', false, 'operations', 'Professional', 'Users'],
  ['manager:attendance-monthly-history', 'attendance-monthly-history', 'attendance', 'Monthly History', 'mod_attendance', false, 'operations', 'Professional', 'Fingerprint'],
  ['manager:attendance-absentee-report', 'attendance-absentee-report', 'attendance', 'Absentee Report', 'mod_attendance', false, 'operations', 'Professional', 'Fingerprint'],
  ['manager:attendance-qr-scanner', 'attendance-qr-scanner', 'attendance', 'QR Scanner', 'mod_barcode_qr', false, 'operations', 'Professional', 'QrCode'],
  ['manager:accounting-expenses', 'accounting-expenses', 'accounting', 'Expenses', 'mod_accounts', false, 'finance', 'Professional', 'Calculator'],
  ['manager:accounting-daily-settlement', 'accounting-daily-settlement', 'accounting', 'Daily Settlement', 'mod_accounts', false, 'finance', 'Professional', 'Calculator'],
  ['manager:accounting-seat-gap-report', 'accounting-seat-gap-report', 'accounting', 'Seat Gap Report', 'mod_analytics', false, 'developer', 'Professional', 'Zap'],
  ['manager:assets-register', 'assets-register', 'assets', 'Assets Register', 'mod_accounts', false, 'operations', 'Enterprise', 'Box'],
  ['manager:assets-maintenance', 'assets-maintenance', 'assets', 'Asset Maintenance', 'mod_accounts', false, 'operations', 'Enterprise', 'Box'],
  ['manager:communication-complaints', 'communication-complaints', 'communication', 'Complaints', 'mod_communication', false, 'engagement', 'Starter', 'BellRing'],
  ['manager:communication-notification-center', 'communication-notification-center', 'communication', 'Notification Center', 'mod_communication', false, 'engagement', 'Starter', 'BellRing'],
  ['manager:communication-whatsapp-logs', 'communication-whatsapp-logs', 'communication', 'WhatsApp Logs', 'mod_whatsapp', false, 'engagement', 'Professional', 'MessageSquare'],
  ['manager:communication-whatsapp-templates', 'communication-whatsapp-templates', 'communication', 'WhatsApp Templates', 'mod_whatsapp', false, 'engagement', 'Professional', 'MessageSquare'],
  ['manager:settings-help-support', 'settings-help-support', 'settings', 'Help & Support', 'mod_dashboard', true, 'core', 'Starter', 'LayoutDashboard'],
  ['manager:settings-branch-info', 'settings-branch-info', 'settings', 'Branch Info', 'mod_dashboard', true, 'core', 'Starter', 'LayoutDashboard'],
  ['manager:settings-security', 'settings-security', 'settings', 'Security Settings', 'mod_dashboard', true, 'core', 'Starter', 'KeyRound'],
];

function buildModules(portalScope: FeaturePortalScope, tuples: readonly SubmoduleTuple[]): ModuleDefinition[] {
  return tuples.map(([id, key, domain, name, parentModuleId, isCore, category, minPlanTier, iconName]) => ({
    id,
    key,
    name,
    description: `${portalScope} ${domain} submodule linked to ${parentModuleId}${isCore ? ' (core mandatory).' : '.'}`,
    category,
    iconName,
    minPlanTier,
    portalScope,
    parentModuleId,
    isCore,
    apiEndpoints: [],
  }));
}

export const ADMIN_PORTAL_MODULES: ModuleDefinition[] = buildModules('ADMIN', ADMIN_SUBMODULE_TUPLES);
export const MANAGER_PORTAL_MODULES: ModuleDefinition[] = buildModules('MANAGER', MANAGER_SUBMODULE_TUPLES);
export const ALL_PORTAL_SUBMODULES: ModuleDefinition[] = [...ADMIN_PORTAL_MODULES, ...MANAGER_PORTAL_MODULES];

export function defaultStateForModule(mod: ModuleDefinition): PlatformModuleState {
  return {
    moduleId: mod.id,
    portalScope: mod.portalScope ?? 'BOTH',
    parentModuleId: mod.parentModuleId ?? null,
    isCore: Boolean(mod.isCore),
    platformDefault: true,
    starterPlanAllowed: mod.isCore ? true : mod.minPlanTier === 'Starter',
    professionalPlanAllowed: mod.isCore ? true : mod.minPlanTier !== 'Enterprise',
    enterprisePlanAllowed: true,
    customPlanAllowed: Boolean(mod.isCore),
  };
}
