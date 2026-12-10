# Superadmin users-directory Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (users-roles-permissions, users-security-accounts) from users-directory.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: users-directory can no longer be compiled/repaired in isolation and a change in a sibling silently alters users-directory behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `superadmin-users/common/`, `superadmin-users/shared/` or loose business files at the superadmin-users root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call superadmin-users-directory-read.repository.ts from controllers such as SuperadminUsersDirectoryCommandController; only services of users-directory may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside users-directory's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (SuperadminJwtAuthGuard, SuperadminRolesGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83

6. **Never remove or rename the permission checks `superadmin.users.directory.view`, `superadmin.users.directory.detail`, `superadmin.users.directory.create`, `superadmin.users.directory.update`, `superadmin.users.directory.whatsapp_dispatch` in SuperadminUsersDirectoryBulkWhatsappDispatchService, SuperadminUsersDirectoryUserCreateService.**
   Consequence: Endpoints would become reachable by any authenticated superadmin-scope token regardless of the granular permission.
   Rule: 83

7. **Never drop the Idempotency-Key handling on POST /api/v1/superadmin/users/directory.**
   Consequence: Client/network retries will create duplicate invoices/records/side effects.
   Rule: 103

8. **Never emit event names as inline strings; use the constants (`USERS.DIRECTORY.USER_CREATED`, `USERS.DIRECTORY.USER_UPDATED`, `USERS.DIRECTORY.WHATSAPP_DISPATCHED`) and keep the `DOMAIN.ENTITY.ACTION` format.**
   Consequence: Consumers and the host event-registry aggregation will miss or mis-route the event.
   Rule: 50, 0A.2 item 7
