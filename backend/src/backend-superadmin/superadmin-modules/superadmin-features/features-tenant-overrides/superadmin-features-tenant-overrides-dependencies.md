# features-tenant-overrides dependencies

Frontend route: `app/frontend_superadmin/superadmin_features/features_overview/page.tsx`

Evidence: api/superadmin_features_overview.api.ts:37,61,100,133

API adapter source inventory: app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api.ts

Relevant client functions: fetchGovernanceTenants, fetchTenantOverrides, saveTenantOverride, deleteTenantOverride.

Separate tenant override lifecycle and platform default operations. Branch-specific and entitlement candidates remain unfrozen.

Rule 49: host and event contracts NOT_VERIFIED; no cross-sibling imports or new dependencies authorized.
