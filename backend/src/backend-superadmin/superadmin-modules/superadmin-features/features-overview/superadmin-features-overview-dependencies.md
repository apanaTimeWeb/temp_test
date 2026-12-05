# superadmin-features-overview-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_features/features_overview/page.tsx`
  - API source: app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api.ts
  - Client functions: fetchGovernanceTenants, fetchPlatformModuleStates, fetchTenantOverrides, updatePlatformToggle, saveTenantOverride, deleteTenantOverride, simulateFeaturesApiGuard
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.
