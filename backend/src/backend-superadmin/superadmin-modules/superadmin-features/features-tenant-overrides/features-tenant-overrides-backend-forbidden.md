# Superadmin features-tenant-overrides Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (features-overview) from features-tenant-overrides.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: features-tenant-overrides can no longer be compiled/repaired in isolation and a change in a sibling silently alters features-tenant-overrides behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `superadmin-features/common/`, `superadmin-features/shared/` or loose business files at the superadmin-features root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call SuperadminFeaturesTenantOverridesSearchRepository (tables superadmin_features_tenant_overrides_records) from controllers such as SuperadminFeaturesTenantOverridesCommandController; only services of features-tenant-overrides may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside features-tenant-overrides's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (SuperadminJwtAuthGuard, SuperadminRolesGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83

6. **Never remove or rename the permission checks `superadmin.features.tenant_overrides.view`, `superadmin.features.tenant_overrides.save`, `superadmin.features.tenant_overrides.delete` in SuperadminFeaturesTenantOverridesQueryService.**
   Consequence: Endpoints would become reachable by any authenticated superadmin-scope token regardless of the granular permission.
   Rule: 83

7. **Never return ORM entities (`SuperadminFeaturesTenantOverridesTenantFeatureOverrideEntity`) from services or controllers; map to domain/response objects first.**
   Consequence: A column rename or lazy relation leaks into API responses and breaks the frozen contract.
   Rule: 89

8. **Never add inline `CREATE TABLE IF NOT EXISTS` to repositories; schema changes belong in `features-tenant-overrides-migrations/` (1 existing).**
   Consequence: Schema drift between environments and unreviewable DDL running at runtime.
   Rule: 24
