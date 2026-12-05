# features-tenant-overrides contract draft

Frontend route: `app/frontend_superadmin/superadmin_features/features_overview/page.tsx`

Evidence: api/superadmin_features_overview.api.ts:37,61,100,133

API adapter source inventory: app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api.ts

Relevant client functions: fetchGovernanceTenants, fetchTenantOverrides, saveTenantOverride, deleteTenantOverride.

Separate tenant override lifecycle and platform default operations. Branch-specific and entitlement candidates remain unfrozen.

Rule 67: NOT_VERIFIED. No authoritative API, persistence, or event contract asserted. No runtime registration.
