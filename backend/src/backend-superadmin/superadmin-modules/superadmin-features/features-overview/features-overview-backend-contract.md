# features-overview-backend-contract.md

Status: NOT_VERIFIED / Rule 67 freeze pending.

- Frontend route: `app/frontend_superadmin/superadmin_features/features_overview/page.tsx`
  - API source: app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api.ts
  - Client functions: fetchGovernanceTenants, fetchPlatformModuleStates, fetchTenantOverrides, updatePlatformToggle, saveTenantOverride, deleteTenantOverride, simulateFeaturesApiGuard
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

No authoritative server API, permission, persistence or event contract is asserted. Shared host infrastructure remains host-owned.
