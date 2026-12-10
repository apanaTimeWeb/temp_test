// RESPONSIBILITY: Route prefix, permission codes, limits and event names for features-overview.
// FLOW: SuperadminFeaturesOverviewPlanEntitlementUpdateService | SuperadminFeaturesOverviewPlatformToggleService -> superadmin-features-overview-events.constants.ts

export const SUPERADMIN_FEATURES_OVERVIEW_EVENTS = {
  PLATFORM_DEFAULT_TOGGLED: 'FEATURES.PLATFORM_DEFAULT.TOGGLED',
  PLAN_ENTITLEMENT_UPDATED: 'FEATURES.PLAN_ENTITLEMENT.UPDATED',
} as const;
