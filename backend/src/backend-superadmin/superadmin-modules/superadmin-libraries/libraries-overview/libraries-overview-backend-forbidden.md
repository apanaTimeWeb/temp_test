# Superadmin libraries-overview Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (libraries-onboarding-setup, libraries-profile-configuration) from libraries-overview.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: libraries-overview can no longer be compiled/repaired in isolation and a change in a sibling silently alters libraries-overview behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `superadmin-libraries/common/`, `superadmin-libraries/shared/` or loose business files at the superadmin-libraries root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call SuperadminLibrariesOverviewEnrichedDirectoryRepository (tables libraries, superadmin_saas_subscriptions, superadmin_saas_plans) from controllers such as LibraryDirectoryCommandController; only services of libraries-overview may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside libraries-overview's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (CorePlatformJwtGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83

6. **Never emit event names as inline strings; use the constants (`LIBRARIES.LIBRARY.CREATED`, `LIBRARIES.LIBRARY.UPDATED`, `LIBRARIES.LIBRARY.STATUS_CHANGED`, `LIBRARIES.ACCOUNT.CREATED` (+1 more)) and keep the `DOMAIN.ENTITY.ACTION` format.**
   Consequence: Consumers and the host event-registry aggregation will miss or mis-route the event.
   Rule: 50, 0A.2 item 7
