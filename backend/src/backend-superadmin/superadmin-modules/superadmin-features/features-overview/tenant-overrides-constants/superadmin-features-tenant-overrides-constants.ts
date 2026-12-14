// RESPONSIBILITY: Route prefix, permission codes, limits and event names for features-tenant-overrides.
// FLOW: SuperadminFeaturesTenantOverridesCommandController | SuperadminFeaturesTenantOverridesQueryController | SuperadminFeaturesTenantOverridesQueryService -> superadmin-features-tenant-overrides-constants.ts

export const SUPERADMIN_FEATURES_TENANT_OVERRIDES_MODULE =
  'superadmin-features-tenant-overrides' as const;
export const SUPERADMIN_FEATURES_TENANT_OVERRIDES_ROUTE_PREFIX =
  'superadmin/features/tenant-overrides' as const;

export const SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS = {
  VIEW: 'superadmin.features.tenant_overrides.view',
  SAVE: 'superadmin.features.tenant_overrides.save',
  DELETE: 'superadmin.features.tenant_overrides.delete',
} as const;
