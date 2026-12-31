// RESPONSIBILITY: Canonical 1:1 registry mapping all 34 Admin and 37 Manager submodules to portal scope, core lock, parent commercial bundle, and default plan tier.
// FLOW: core-feature-entitlement-resolver & superadmin-features -> core-feature-entitlement.catalog.ts

import type {
  FeatureCatalogEntry,
  FeaturePlanTier,
  FeaturePortal,
} from '@/core/feature-governance/core-feature-entitlement.types.js';

type CatalogTuple = readonly [
  moduleId: string,
  key: string,
  domain: string,
  name: string,
  parentModuleId: string,
  isCore: boolean,
  category: FeatureCatalogEntry['category'],
  defaultMinPlanTier: FeaturePlanTier,
];

const ADMIN_TUPLES: readonly CatalogTuple[] = [
  ['admin:dashboard-overview', 'dashboard-overview', 'dashboard', 'Dashboard Overview', 'mod_dashboard', true, 'core', 'Starter'],
  ['admin:dashboard-reports', 'dashboard-reports', 'dashboard', 'Reports & Analytics', 'mod_reports', false, 'core', 'Professional'],
  ['admin:members-directory', 'members-directory', 'members', 'Members Directory', 'mod_members', true, 'core', 'Starter'],
  ['admin:members-enquiries', 'members-enquiries', 'members', 'Enquiries', 'mod_members', false, 'core', 'Starter'],
  ['admin:members-plans', 'members-plans', 'members', 'Plans & Packages', 'mod_members', true, 'core', 'Starter'],
  ['admin:members-coupons', 'members-coupons', 'members', 'Coupons & Discounts', 'mod_finance', false, 'finance', 'Professional'],
  ['admin:members-blacklist', 'members-blacklist', 'members', 'Blacklist', 'mod_members', false, 'core', 'Professional'],
  ['admin:seats-matrix', 'seats-matrix', 'seats', 'Seat Matrix', 'mod_seats', true, 'operations', 'Starter'],
  ['admin:seats-management', 'seats-management', 'seats', 'Seats Management', 'mod_seats', true, 'operations', 'Starter'],
  ['admin:shifts-management', 'shifts-management', 'shifts', 'Shifts Management', 'mod_seats', true, 'operations', 'Starter'],
  ['admin:shifts-gap', 'shifts-gap', 'shifts', 'Shift Gap Analytics', 'mod_analytics', false, 'developer', 'Professional'],
  ['admin:lockers-matrix', 'lockers-matrix', 'lockers', 'Locker Matrix', 'mod_lockers', false, 'operations', 'Professional'],
  ['admin:finance-payments', 'finance-payments', 'finance', 'Payments', 'mod_finance', true, 'finance', 'Starter'],
  ['admin:finance-refunds', 'finance-refunds', 'finance', 'Refunds Approval', 'mod_finance', false, 'finance', 'Starter'],
  ['admin:finance-referrals', 'finance-referrals', 'finance', 'Referrals', 'mod_finance', false, 'finance', 'Professional'],
  ['admin:finance-auto-suspend', 'finance-auto-suspend', 'finance', 'Auto Suspend & Defaulters', 'mod_finance', false, 'finance', 'Professional'],
  ['admin:finance-security-deposits', 'finance-security-deposits', 'finance', 'Security Deposits Ledger', 'mod_finance', false, 'finance', 'Starter'],
  ['admin:accounting-daily-settlement', 'accounting-daily-settlement', 'accounting', 'Daily Settlement', 'mod_accounts', false, 'finance', 'Professional'],
  ['admin:accounting-expenses', 'accounting-expenses', 'accounting', 'Expenses', 'mod_accounts', false, 'finance', 'Professional'],
  ['admin:accounting-financial-reports', 'accounting-financial-reports', 'accounting', 'Financial Reports', 'mod_accounts', false, 'finance', 'Professional'],
  ['admin:accounting-seat-gap-report', 'accounting-seat-gap-report', 'accounting', 'Seat Gap Report', 'mod_analytics', false, 'developer', 'Professional'],
  ['admin:assets-register', 'assets-register', 'assets', 'Assets Register', 'mod_accounts', false, 'operations', 'Enterprise'],
  ['admin:communication-notices', 'communication-notices', 'communication', 'Notices', 'mod_communication', false, 'engagement', 'Starter'],
  ['admin:communication-complaints', 'communication-complaints', 'communication', 'Complaints', 'mod_communication', false, 'engagement', 'Starter'],
  ['admin:communication-notification-center', 'communication-notification-center', 'communication', 'Notification Center', 'mod_communication', false, 'engagement', 'Starter'],
  ['admin:communication-whatsapp-templates', 'communication-whatsapp-templates', 'communication', 'WhatsApp Templates', 'mod_whatsapp', false, 'engagement', 'Professional'],
  ['admin:communication-whatsapp-logs', 'communication-whatsapp-logs', 'communication', 'WhatsApp Logs', 'mod_whatsapp', false, 'engagement', 'Professional'],
  ['admin:staff-directory', 'staff-directory', 'staff', 'Staff & Managers', 'mod_staff', false, 'operations', 'Professional'],
  ['admin:staff-attendance', 'staff-attendance', 'staff', 'Staff Attendance & Shifts', 'mod_staff', false, 'operations', 'Professional'],
  ['admin:staff-payroll', 'staff-payroll', 'staff', 'Staff Payroll & Salaries', 'mod_staff', false, 'operations', 'Enterprise'],
  ['admin:settings-profile', 'settings-profile', 'settings', 'Admin Profile', 'mod_dashboard', true, 'core', 'Starter'],
  ['admin:settings-branches', 'settings-branches', 'settings', 'Branches', 'mod_dashboard', true, 'core', 'Starter'],
  ['admin:settings-security', 'settings-security', 'settings', 'Security & Sessions', 'mod_dashboard', true, 'core', 'Starter'],
  ['admin:settings-support', 'settings-support', 'settings', 'Support', 'mod_dashboard', true, 'core', 'Starter'],
];

const MANAGER_TUPLES: readonly CatalogTuple[] = [
  ['manager:dashboard-overview', 'dashboard-overview', 'dashboard', 'Dashboard Overview', 'mod_dashboard', true, 'core', 'Starter'],
  ['manager:dashboard-reports', 'dashboard-reports', 'dashboard', 'Reports & Analytics', 'mod_reports', false, 'core', 'Professional'],
  ['manager:members-enquiries', 'members-enquiries', 'members', 'Enquiries', 'mod_members', false, 'core', 'Starter'],
  ['manager:members-directory', 'members-directory', 'members', 'Member Directory', 'mod_members', true, 'core', 'Starter'],
  ['manager:members-new-admission', 'members-new-admission', 'members', 'New Admission', 'mod_members', true, 'core', 'Starter'],
  ['manager:members-group-admission', 'members-group-admission', 'members', 'Group Admission', 'mod_members', false, 'core', 'Professional'],
  ['manager:members-alumni', 'members-alumni', 'members', 'Alumni', 'mod_members', false, 'core', 'Professional'],
  ['manager:members-referral-bonus', 'members-referral-bonus', 'members', 'Referral Bonus', 'mod_finance', false, 'finance', 'Professional'],
  ['manager:members-id-card-generator', 'members-id-card-generator', 'members', 'ID Card Generator', 'mod_barcode_qr', false, 'operations', 'Professional'],
  ['manager:seats-matrix', 'seats-matrix', 'seats', 'Seat Matrix', 'mod_seats', true, 'operations', 'Starter'],
  ['manager:seats-history', 'seats-history', 'seats', 'Seat History', 'mod_seats', false, 'operations', 'Professional'],
  ['manager:lockers-management', 'lockers-management', 'lockers', 'Lockers', 'mod_lockers', false, 'operations', 'Professional'],
  ['manager:finance-collect-fee', 'finance-collect-fee', 'finance', 'Collect Fee', 'mod_finance', true, 'finance', 'Starter'],
  ['manager:finance-subscriptions', 'finance-subscriptions', 'finance', 'Subscriptions', 'mod_finance', true, 'finance', 'Starter'],
  ['manager:finance-renewals', 'finance-renewals', 'finance', 'Renewals', 'mod_finance', true, 'finance', 'Starter'],
  ['manager:finance-payment-promises', 'finance-payment-promises', 'finance', 'Payment Promises', 'mod_finance', false, 'finance', 'Professional'],
  ['manager:finance-trust-scores', 'finance-trust-scores', 'finance', 'Trust Scores', 'mod_analytics', false, 'developer', 'Professional'],
  ['manager:finance-security-deposits', 'finance-security-deposits', 'finance', 'Security Deposits', 'mod_finance', false, 'finance', 'Starter'],
  ['manager:finance-fines-payments', 'finance-fines-payments', 'finance', 'Fines & Payments', 'mod_finance', false, 'finance', 'Professional'],
  ['manager:finance-auto-suspend', 'finance-auto-suspend', 'finance', 'Auto Suspend', 'mod_finance', false, 'finance', 'Professional'],
  ['manager:attendance-daily', 'attendance-daily', 'attendance', 'Daily Attendance', 'mod_attendance', true, 'operations', 'Starter'],
  ['manager:attendance-monthly-history', 'attendance-monthly-history', 'attendance', 'Monthly History', 'mod_attendance', false, 'operations', 'Professional'],
  ['manager:attendance-absentee-report', 'attendance-absentee-report', 'attendance', 'Absentee Report', 'mod_attendance', false, 'operations', 'Professional'],
  ['manager:attendance-qr-scanner', 'attendance-qr-scanner', 'attendance', 'QR Scanner', 'mod_barcode_qr', false, 'operations', 'Professional'],
  ['manager:attendance-staff', 'attendance-staff', 'attendance', 'Staff Attendance', 'mod_attendance', false, 'operations', 'Professional'],
  ['manager:accounting-expenses', 'accounting-expenses', 'accounting', 'Expenses', 'mod_accounts', false, 'finance', 'Professional'],
  ['manager:accounting-daily-settlement', 'accounting-daily-settlement', 'accounting', 'Daily Settlement', 'mod_accounts', false, 'finance', 'Professional'],
  ['manager:accounting-seat-gap-report', 'accounting-seat-gap-report', 'accounting', 'Seat Gap Report', 'mod_analytics', false, 'developer', 'Professional'],
  ['manager:assets-register', 'assets-register', 'assets', 'Assets Register', 'mod_accounts', false, 'operations', 'Enterprise'],
  ['manager:assets-maintenance', 'assets-maintenance', 'assets', 'Asset Maintenance', 'mod_accounts', false, 'operations', 'Enterprise'],
  ['manager:communication-complaints', 'communication-complaints', 'communication', 'Complaints', 'mod_communication', false, 'engagement', 'Starter'],
  ['manager:communication-notification-center', 'communication-notification-center', 'communication', 'Notification Center', 'mod_communication', false, 'engagement', 'Starter'],
  ['manager:communication-whatsapp-logs', 'communication-whatsapp-logs', 'communication', 'WhatsApp Logs', 'mod_whatsapp', false, 'engagement', 'Professional'],
  ['manager:communication-whatsapp-templates', 'communication-whatsapp-templates', 'communication', 'WhatsApp Templates', 'mod_whatsapp', false, 'engagement', 'Professional'],
  ['manager:settings-help-support', 'settings-help-support', 'settings', 'Help & Support', 'mod_dashboard', true, 'core', 'Starter'],
  ['manager:settings-branch-info', 'settings-branch-info', 'settings', 'Branch Info', 'mod_dashboard', true, 'core', 'Starter'],
  ['manager:settings-security', 'settings-security', 'settings', 'Security Settings', 'mod_dashboard', true, 'core', 'Starter'],
];

function materialize(portal: FeaturePortal, rows: readonly CatalogTuple[]): readonly FeatureCatalogEntry[] {
  return Object.freeze(
    rows.map(([moduleId, key, domain, name, parentModuleId, isCore, category, defaultMinPlanTier]) =>
      Object.freeze({ moduleId, key, portal, domain, name, parentModuleId, isCore, category, defaultMinPlanTier }),
    ),
  );
}

export const ADMIN_FEATURE_CATALOG = materialize('ADMIN', ADMIN_TUPLES);
export const MANAGER_FEATURE_CATALOG = materialize('MANAGER', MANAGER_TUPLES);
export const PORTAL_FEATURE_CATALOG = Object.freeze([...ADMIN_FEATURE_CATALOG, ...MANAGER_FEATURE_CATALOG]);

const CATALOG_BY_ID = new Map<string, FeatureCatalogEntry>(
  PORTAL_FEATURE_CATALOG.map((entry) => [entry.moduleId, entry]),
);

export function getPortalCatalog(portal: FeaturePortal): readonly FeatureCatalogEntry[] {
  return portal === 'ADMIN' ? ADMIN_FEATURE_CATALOG : MANAGER_FEATURE_CATALOG;
}

export function getCatalogEntry(moduleId: string): FeatureCatalogEntry | null {
  return CATALOG_BY_ID.get(moduleId.trim()) ?? null;
}

/**
 * Strict Billing-Recovery whitelist permitted when a tenant subscription is
 * SUSPENDED, CANCELLED, EXPIRED, or past expires_at.
 * Operational isCore modules (Collect Fee, Attendance, New Admission, Seats,
 * Members, Subscriptions, Renewals, Payments, Plans) are intentionally EXCLUDED
 * so non-paying tenants cannot continue operating the library for free.
 */
export const BILLING_RECOVERY_MODULE_IDS: ReadonlySet<string> = new Set([
  'admin:settings-profile',
  'admin:settings-support',
  'admin:settings-security',
  'manager:settings-help-support',
  'manager:settings-security',
]);

export function isCoreModuleId(moduleId: string): boolean {
  const entry = CATALOG_BY_ID.get(moduleId.trim());
  return entry ? entry.isCore : false;
}

export function isBillingRecoveryModuleId(moduleId: string): boolean {
  return BILLING_RECOVERY_MODULE_IDS.has(moduleId.trim());
}

export function planDefaultsForTier(minTier: FeaturePlanTier): {
  readonly starterPlanAllowed: boolean;
  readonly professionalPlanAllowed: boolean;
  readonly enterprisePlanAllowed: boolean;
  readonly customPlanAllowed: boolean;
} {
  if (minTier === 'Starter') {
    return Object.freeze({ starterPlanAllowed: true, professionalPlanAllowed: true, enterprisePlanAllowed: true, customPlanAllowed: false });
  }
  if (minTier === 'Professional') {
    return Object.freeze({ starterPlanAllowed: false, professionalPlanAllowed: true, enterprisePlanAllowed: true, customPlanAllowed: false });
  }
  return Object.freeze({ starterPlanAllowed: false, professionalPlanAllowed: false, enterprisePlanAllowed: true, customPlanAllowed: false });
}
