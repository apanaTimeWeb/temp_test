// RESPONSIBILITY: Route prefix, permission codes, limits and event names for features-overview.
// FLOW: SuperadminFeaturesOverviewApiGuardSimulationService | SuperadminFeaturesOverviewCommandController | SuperadminFeaturesOverviewFilterDto | SuperadminFeaturesOverviewPlanEntitlementUpdateService | +4 more -> superadmin-features-overview-constants.ts

import {
  getCatalogEntry,
  planDefaultsForTier,
  PORTAL_FEATURE_CATALOG,
} from '@/core/feature-governance/core-feature-entitlement.catalog.js';

export const SUPERADMIN_FEATURES_OVERVIEW_MODULE = 'superadmin-features-overview' as const;
export const SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX = 'superadmin/features/overview' as const;

export const SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS = {
  VIEW: 'superadmin.features.overview.view',
  PLATFORM_TOGGLE: 'superadmin.features.overview.platform_toggle',
  PLAN_ENTITLEMENT_UPDATE: 'superadmin.features.overview.plan_entitlement.update',
  API_SIMULATE: 'superadmin.features.overview.api_simulate',
} as const;

export const SUPERADMIN_FEATURE_CATEGORIES = [
  'core',
  'operations',
  'finance',
  'engagement',
  'developer',
] as const;

export const SUPERADMIN_GOVERNANCE_LEVELS = [
  'platform_default',
  'starter',
  'professional',
  'enterprise',
  'custom',
] as const;

export const CANONICAL_LIBRARY_MODULE_CATALOG = [
  { moduleId: 'mod_dashboard', key: 'dashboard', name: 'Dashboard', category: 'core', minPlanTier: 'Starter', isCore: true },
  { moduleId: 'mod_lockers', key: 'lockers', name: 'Locker Management', category: 'operations', minPlanTier: 'Professional', isCore: false },
  { moduleId: 'mod_members', key: 'members', name: 'Members', category: 'core', minPlanTier: 'Starter', isCore: false },
  { moduleId: 'mod_seats', key: 'seats', name: 'Seat Management', category: 'operations', minPlanTier: 'Starter', isCore: false },
  { moduleId: 'mod_attendance', key: 'attendance', name: 'Attendance & Biometrics', category: 'operations', minPlanTier: 'Starter', isCore: false },
  { moduleId: 'mod_finance', key: 'finance', name: 'Finance', category: 'finance', minPlanTier: 'Starter', isCore: false },
  { moduleId: 'mod_accounts', key: 'accounts', name: 'Accounts', category: 'finance', minPlanTier: 'Professional', isCore: false },
  { moduleId: 'mod_communication', key: 'communication', name: 'Communication', category: 'engagement', minPlanTier: 'Starter', isCore: false },
  { moduleId: 'mod_staff', key: 'staff_management', name: 'Staff Management', category: 'operations', minPlanTier: 'Professional', isCore: false },
  { moduleId: 'mod_reports', key: 'reports', name: 'Reports', category: 'core', minPlanTier: 'Starter', isCore: false },
  { moduleId: 'mod_export_import', key: 'export_import', name: 'Export & Import', category: 'operations', minPlanTier: 'Starter', isCore: false },
  { moduleId: 'mod_analytics', key: 'advanced_analytics', name: 'Advanced Analytics', category: 'developer', minPlanTier: 'Professional', isCore: false },
  { moduleId: 'mod_whatsapp', key: 'whatsapp_integration', name: 'WhatsApp Integration', category: 'engagement', minPlanTier: 'Professional', isCore: false },
  { moduleId: 'mod_sms', key: 'sms_integration', name: 'SMS Integration', category: 'engagement', minPlanTier: 'Starter', isCore: false },
  { moduleId: 'mod_barcode_qr', key: 'barcode_qr', name: 'Barcode/QR', category: 'operations', minPlanTier: 'Starter', isCore: false },
  { moduleId: 'mod_api_access', key: 'api_access', name: 'API Access', category: 'developer', minPlanTier: 'Enterprise', isCore: false },
] as const;

export const SUPERADMIN_FEATURE_PORTAL_SCOPES = ['ADMIN', 'MANAGER', 'BOTH'] as const;

export function buildCanonicalModuleDefault(moduleId: string) {
  const entry = CANONICAL_LIBRARY_MODULE_CATALOG.find((m) => m.moduleId === moduleId);
  if (entry) {
    const defaults = planDefaultsForTier(entry.minPlanTier);
    return {
      moduleId: entry.moduleId,
      key: entry.key,
      name: entry.name,
      description: `${entry.name} module governance state`,
      category: entry.category,
      minPlanTier: entry.minPlanTier,
      portalScope: 'BOTH' as const,
      parentModuleId: null,
      isCore: entry.isCore,
      apiEndpoints: [] as readonly string[],
      platformDefault: true,
      starterPlanAllowed: defaults.starterPlanAllowed,
      professionalPlanAllowed: defaults.professionalPlanAllowed,
      enterprisePlanAllowed: defaults.enterprisePlanAllowed,
      customPlanAllowed: Boolean(entry.isCore),
      isPersisted: false,
      updatedAt: new Date().toISOString(),
    } as const;
  }
  const portalEntry = getCatalogEntry(moduleId);
  if (!portalEntry) return null;
  const defaults = planDefaultsForTier(portalEntry.defaultMinPlanTier);
  return {
    moduleId: portalEntry.moduleId,
    key: portalEntry.key,
    name: portalEntry.name,
    description: `${portalEntry.portal} ${portalEntry.domain} submodule (${portalEntry.key})`,
    category: portalEntry.category,
    minPlanTier: portalEntry.defaultMinPlanTier,
    portalScope: portalEntry.portal,
    parentModuleId: portalEntry.parentModuleId,
    isCore: portalEntry.isCore,
    apiEndpoints: [] as readonly string[],
    platformDefault: true,
    starterPlanAllowed: defaults.starterPlanAllowed,
    professionalPlanAllowed: defaults.professionalPlanAllowed,
    enterprisePlanAllowed: defaults.enterprisePlanAllowed,
    customPlanAllowed: Boolean(portalEntry.isCore),
    isPersisted: false,
    updatedAt: new Date().toISOString(),
  } as const;
}

export function listAllCanonicalCatalogDefaults() {
  const legacy = CANONICAL_LIBRARY_MODULE_CATALOG.map((m) => buildCanonicalModuleDefault(m.moduleId)!);
  const granular = PORTAL_FEATURE_CATALOG.map((m) => buildCanonicalModuleDefault(m.moduleId)!);
  return [...legacy, ...granular];
}
