# features-overview dependencies

Frontend route: `app/frontend_superadmin/superadmin_features/features_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api.ts

Relevant client functions: fetchPlatformModuleStates, updatePlatformToggle, simulateFeaturesApiGuard.

Platform defaults and guard simulation; tenant overrides moved. Plan entitlements/branch operations are unresolved, not approved.

Rule 49: host and event contracts NOT_VERIFIED; no cross-sibling imports or new dependencies authorized.
