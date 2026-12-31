// RESPONSIBILITY: Canonical registry of all 16 Library commercial bundles with verified admin/manager API prefixes, honest core-child & unwired flags.
import type { ModuleDefinition } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';

export const ALL_16_LIBRARY_MODULES: ModuleDefinition[] = [
  {
    id: 'mod_dashboard', key: 'dashboard', name: 'Dashboard',
    description: 'Core operational KPI overview, profile, branches, security, and support screens (all 9 child screens are core-locked).',
    category: 'core', iconName: 'LayoutDashboard', minPlanTier: 'Starter', isCore: true, hasCoreChildren: true,
    apiEndpoints: ['/api/v1/admin/dashboard/overview', '/api/v1/manager/dashboard/overview'],
  },
  {
    id: 'mod_lockers', key: 'lockers', name: 'Locker Management',
    description: 'Student locker allocation, locker numbering matrix, security deposit tracking, and key handovers.',
    category: 'operations', iconName: 'Box', minPlanTier: 'Professional',
    apiEndpoints: ['/api/v1/admin/seats_shifts_lockers/lockers', '/api/v1/manager/lockers'],
  },
  {
    id: 'mod_members', key: 'members', name: 'Members',
    description: 'Student registration, enquiries, plans, blacklist, alumni, and group admission (core directory/admission screens stay ON).',
    category: 'core', iconName: 'Users', minPlanTier: 'Starter', hasCoreChildren: true,
    apiEndpoints: ['/api/v1/admin/members', '/api/v1/manager/members/directory'],
  },
  {
    id: 'mod_seats', key: 'seats', name: 'Seat Management',
    description: 'Visual seat matrix, shift scheduling, and seat allocation history (core matrix/shift screens stay ON).',
    category: 'operations', iconName: 'Layers', minPlanTier: 'Starter', hasCoreChildren: true,
    apiEndpoints: ['/api/v1/admin/seats', '/api/v1/admin/shifts', '/api/v1/manager/seats/matrix'],
  },
  {
    id: 'mod_attendance', key: 'attendance', name: 'Attendance & Biometrics',
    description: 'Daily attendance register, monthly history, and absentee reports (core daily register stays ON).',
    category: 'operations', iconName: 'Fingerprint', minPlanTier: 'Starter', hasCoreChildren: true,
    apiEndpoints: ['/api/v1/manager/attendance/daily', '/api/v1/manager/attendance/monthly-history'],
  },
  {
    id: 'mod_finance', key: 'finance', name: 'Finance',
    description: 'Student fee collection, refunds, deposits, referrals, fines, and auto-suspend (core fee/subscription screens stay ON).',
    category: 'finance', iconName: 'Wallet', minPlanTier: 'Starter', hasCoreChildren: true,
    apiEndpoints: ['/api/v1/admin/finance/payments', '/api/v1/manager/finance/collect-fee'],
  },
  {
    id: 'mod_accounts', key: 'accounts', name: 'Accounts',
    description: 'Day-end cash drawer settlement, petty expenses, financial reports, and asset register.',
    category: 'finance', iconName: 'Calculator', minPlanTier: 'Professional',
    apiEndpoints: ['/api/v1/admin/accounting/daily-settlement', '/api/v1/admin/accounting/expenses'],
  },
  {
    id: 'mod_communication', key: 'communication', name: 'Communication',
    description: 'Notice boards, complaints tracking, and in-app notification center across branches.',
    category: 'engagement', iconName: 'BellRing', minPlanTier: 'Starter',
    apiEndpoints: ['/api/v1/admin/communication/notices', '/api/v1/admin/communication/complaints'],
  },
  {
    id: 'mod_staff', key: 'staff_management', name: 'Staff Management',
    description: 'Branch staff directory, attendance & shift rosters, and payroll salaries.',
    category: 'operations', iconName: 'UserCheck', minPlanTier: 'Professional',
    apiEndpoints: ['/api/v1/admin/staff', '/api/v1/admin/staff/attendance', '/api/v1/admin/staff/payroll'],
  },
  {
    id: 'mod_reports', key: 'reports', name: 'Reports',
    description: 'Branch-wise performance, occupancy, attendance, and financial summary reports.',
    category: 'core', iconName: 'FileText', minPlanTier: 'Starter',
    apiEndpoints: ['/api/v1/admin/reports', '/api/v1/manager/reports'],
  },
  {
    id: 'mod_export_import', key: 'export_import', name: 'Export & Import',
    description: 'Enforced by CorePlanCapabilityService (paired with plan exportAccess flag & tenant overrides) for bulk export gates.',
    category: 'operations', iconName: 'FileSpreadsheet', minPlanTier: 'Starter',
    apiEndpoints: [],
  },
  {
    id: 'mod_analytics', key: 'advanced_analytics', name: 'Advanced Analytics',
    description: 'Shift gap analytics, seat gap reports, and member trust score insights.',
    category: 'developer', iconName: 'Zap', minPlanTier: 'Professional',
    apiEndpoints: ['/api/v1/admin/shifts/gap', '/api/v1/admin/accounting/reports/seat-gap'],
  },
  {
    id: 'mod_whatsapp', key: 'whatsapp_integration', name: 'WhatsApp Integration',
    description: 'WhatsApp message templates and delivery logs for Admin and Manager portals.',
    category: 'engagement', iconName: 'MessageSquare', minPlanTier: 'Professional',
    apiEndpoints: ['/api/v1/admin/communication/whatsapp/templates', '/api/v1/manager/communication/whatsapp-logs'],
  },
  {
    id: 'mod_sms', key: 'sms_integration', name: 'SMS Integration',
    description: 'Plan flag only — SMS gateway is not connected and no submodules are wired to this switch yet.',
    category: 'engagement', iconName: 'Send', minPlanTier: 'Starter', unwired: true,
    apiEndpoints: [],
  },
  {
    id: 'mod_barcode_qr', key: 'barcode_qr', name: 'Barcode/QR',
    description: 'Student entry QR scanner check-in and printable digital member ID cards.',
    category: 'operations', iconName: 'QrCode', minPlanTier: 'Starter',
    apiEndpoints: ['/api/v1/manager/attendance/qr-scanner', '/api/v1/manager/members/id-cards'],
  },
  {
    id: 'mod_api_access', key: 'api_access', name: 'API Access',
    description: 'Enforced by CorePlanCapabilityService (paired with plan apiAccess flag & tenant overrides) for API capability gates.',
    category: 'developer', iconName: 'KeyRound', minPlanTier: 'Enterprise',
    apiEndpoints: [],
  },
];

export const SUPERADMIN_FEATURES_OVERVIEW_CONSTANTS = Object.freeze({
  DEFAULT_PAGE_SIZE: 10,
  LEVELS: {
    PLATFORM_DEFAULT: 'Platform Default (System-Wide)',
    PLAN_ENTITLEMENT: 'Plan Entitlement (Starter / Pro / Enterprise / Custom)',
    ACCOUNT_OVERRIDE: 'Account / Branch Override (Custom Exception)',
  },
  CATEGORIES: [
    { id: 'all', label: 'All Modules' },
    { id: 'core', label: 'Core System' },
    { id: 'operations', label: 'Operations & Hardware' },
    { id: 'finance', label: 'Finance & Accounts' },
    { id: 'engagement', label: 'Engagement & Notifications' },
    { id: 'developer', label: 'Developer & Analytics' },
  ],
});
