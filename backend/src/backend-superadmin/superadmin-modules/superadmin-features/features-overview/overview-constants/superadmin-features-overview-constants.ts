// RESPONSIBILITY: Superadmin module artifact for superadmin-features-overview-constants.ts.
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
] as const;
